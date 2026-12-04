// Gate de publicación de CotizaYa: `npm run verificar`. Sale con código 1 mientras falte algo.
// No importa los .ts: lee el texto de la configuración (lib/plantilla.ts, lib/legal.ts) y del esquema SQL.
// Si cambias la forma de esos bloques, ajusta también las expresiones de aquí.
// Lee .env.local (si existe) además de process.env para las variables de conexión.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const raiz = process.cwd();
const fallos = [];
const oks = [];

function leer(ruta) {
  const p = join(raiz, ruta);
  return existsSync(p) ? readFileSync(p, 'utf8') : null;
}

// Quita comentarios para que un "activo: true" o "configurado: true" dentro de una nota no cuente.
function sinComentarios(texto) {
  return texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function archivosDe(dir) {
  const p = join(raiz, dir);
  if (!existsSync(p)) return [];
  const out = [];
  for (const nombre of readdirSync(p)) {
    if (nombre === '__tests__' || nombre === 'node_modules' || nombre === '.next') continue;
    const q = join(p, nombre);
    if (statSync(q).isDirectory()) out.push(...archivosDe(relative(raiz, q)));
    else if (/\.(tsx?|jsx?|sql|md|json)$/.test(nombre) && !/\.test\.[cm]?[jt]sx?$/.test(nombre)) out.push(relative(raiz, q).split(sep).join('/'));
  }
  return out;
}

function cargarEnvLocal() {
  const out = {};
  const texto = leer('.env.local');
  if (!texto) return out;
  for (const linea of texto.split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

const CARPETAS = ['app', 'components', 'lib', 'supabase'];
const SUELTOS = ['GUIA-DE-CONEXION.md', 'README.md', 'docs/ADAPTACION-PARA-IA.md'];
const codigo = CARPETAS.flatMap(archivosDe);
const textoCodigo = codigo.map((f) => leer(f) ?? '').join('\n');

// 1. Marcadores sin resolver en lo que viaja al alumno (código, esquema, guía).
const MARCADOR = /\[(COMPLETAR|VERIFICAR)\b/g;
const conMarcas = [];
for (const f of [...codigo, ...SUELTOS]) {
  const n = ((leer(f) ?? '').match(MARCADOR) ?? []).length;
  if (n) conMarcas.push(`${f} (${n})`);
}
if (conMarcas.length) fallos.push(`Quedan marcadores [COMPLETAR] o [VERIFICAR] en: ${conMarcas.join(', ')}`);
else oks.push('Sin marcadores [COMPLETAR] ni [VERIFICAR] en código, esquema ni guía');

// 2. Bloque conexiones: Supabase y Hotmart deben estar conectados para vender.
const plantilla = sinComentarios(leer('lib/plantilla.ts') ?? '');
const bloque = plantilla.match(/export const conexiones\b[^=]*=\s*\{([^}]*)\}/);
const conexiones = {};
if (!bloque) {
  fallos.push('Falta el bloque `conexiones` en lib/plantilla.ts');
} else {
  for (const [, clave, valor] of bloque[1].matchAll(/(supabase|hotmart|resend)\s*:\s*(true|false)/g)) conexiones[clave] = valor === 'true';
  if (conexiones.supabase) oks.push('conexiones.supabase = true');
  else fallos.push('conexiones.supabase está en false (conecta Supabase, prueba schema.sql y pon true)');
  if (conexiones.hotmart) oks.push('conexiones.hotmart = true');
  else fallos.push('conexiones.hotmart está en false (conecta Hotmart y pon true)');
}

// 3. Variables de conexión: solo las que el código lee, y solo cuando el servicio está conectado.
const entorno = { ...cargarEnvLocal(), ...process.env };
const VARS_CONEXION = {
  hotmart: ['NEXT_PUBLIC_HOTMART_CHECKOUT_ANUAL', 'NEXT_PUBLIC_HOTMART_CHECKOUT_MENSUAL', 'HOTMART_HOTTOK', 'HOTMART_PRODUCTO_ANUAL', 'HOTMART_PRODUCTO_MENSUAL'],
  supabase: ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SERVICE_ROLE_KEY'],
};
for (const servicio of Object.keys(VARS_CONEXION)) {
  if (!conexiones[servicio]) continue;
  const nombre = servicio === 'hotmart' ? 'Hotmart' : 'Supabase';
  const faltan = VARS_CONEXION[servicio].filter((v) => textoCodigo.includes(v) && !entorno[v]);
  if (faltan.length) fallos.push(`Faltan variables de ${nombre} (en .env.local o en Vercel): ${faltan.join(', ')}`);
  else oks.push(`Variables de ${nombre} definidas`);
}

// 4. Datos legales: configurado, cancelación confirmada y al menos un proveedor activo.
const legal = sinComentarios(leer('lib/legal.ts') ?? '');
if (/configurado:\s*true\b/.test(legal)) oks.push('lib/legal.ts: configurado = true');
else fallos.push('lib/legal.ts: configurado sigue en false');
if (/cancelacionConfirmada:\s*true\b/.test(legal)) oks.push('lib/legal.ts: cancelacionConfirmada = true');
else fallos.push('lib/legal.ts: cancelacionConfirmada sigue en false (prueba cómo se cancela en Hotmart)');
if (/activo:\s*true\b/.test(legal)) oks.push('lib/legal.ts: hay un proveedor activo');
else fallos.push('lib/legal.ts: ningún proveedor tiene activo: true (activa solo los que uses)');

// 5. Una sola fuente para el cupo y la versión legal: app y base deben coincidir.
const schema = leer('supabase/schema.sql') ?? '';
const cupoApp = plantilla.match(/export const CUPO_GRATIS\s*=\s*(\d+)/);
const cupoSql = schema.match(/function\s+public\.cupo_gratis\(\)[\s\S]*?select\s+(\d+)/);
if (!cupoApp || !cupoSql) fallos.push('No encuentro CUPO_GRATIS (lib/plantilla.ts) ni cupo_gratis() (supabase/schema.sql)');
else if (cupoApp[1] !== cupoSql[1]) fallos.push(`El cupo gratis no coincide: lib/plantilla.ts ${cupoApp[1]}, supabase/schema.sql ${cupoSql[1]}`);
else oks.push(`Cupo gratis igual en la app y en la base (${cupoApp[1]})`);

const versionApp = legal.match(/version:\s*'([^']+)'/);
const versionSql = schema.match(/function\s+public\.version_legal\(\)[\s\S]*?select\s+'([^']+)'/);
if (!versionApp || !versionSql) fallos.push('No encuentro version (lib/legal.ts) ni version_legal() (supabase/schema.sql)');
else if (versionApp[1] !== versionSql[1]) fallos.push(`La versión legal no coincide: lib/legal.ts ${versionApp[1]}, supabase/schema.sql ${versionSql[1]}`);
else oks.push(`Versión legal igual en la app y en la base (${versionApp[1]})`);

// 6. Webhook de Hotmart y permisos del servidor: se comprueba el código, no el comportamiento en vivo.
const rutaHotmart = leer('lib/server/hotmart.ts') ?? '';
const rutaWebhook = leer('app/api/hotmart/route.ts') ?? '';
const rutaPlan = leer('lib/server/suscripcion.ts') ?? '';
if ((rutaWebhook + rutaHotmart).includes('TODO(comprador)')) fallos.push('El webhook de Hotmart tiene un TODO(comprador) sin resolver');
else oks.push('Webhook de Hotmart sin TODO pendiente');
if (/if \(!cfg\) return respuestaJson\(503/.test(rutaHotmart) && !/\b501\b/.test(rutaWebhook + rutaHotmart)) oks.push('Webhook responde 503 sin configuración (y ya no hay 501)');
else fallos.push('El webhook no responde 503 sin configuración (lib/server/hotmart.ts)');
if (/timingSafeEqual\(/.test(rutaHotmart) && /createHash\('sha256'\)/.test(rutaHotmart)) oks.push('Token de Hotmart comparado en tiempo constante (SHA-256 + timingSafeEqual)');
else fallos.push('Falta la comparación en tiempo constante del hottok (lib/server/hotmart.ts)');
if (rutaHotmart.includes('rpc/aplicar_evento_hotmart') && schema.includes('function public.aplicar_evento_hotmart(')) oks.push('El webhook llama a aplicar_evento_hotmart, que existe en el esquema');
else fallos.push('El webhook no llama a aplicar_evento_hotmart, o la función no está en supabase/schema.sql');
if (rutaPlan.includes('SUPABASE_SERVICE_ROLE_KEY')) fallos.push('lib/server/suscripcion.ts usa la clave de servicio: el plan se lee con el token de la persona');
else oks.push('El plan del servidor se lee con el token de la persona (sin clave de servicio)');

// 7. Esquema de Hotmart: tabla de eventos con RLS, función sin permisos para clientes y search_path en cada función.
if (/alter table public\.pagos_hotmart_eventos enable row level security/.test(schema)) oks.push('Tabla pagos_hotmart_eventos con RLS');
else fallos.push('La tabla pagos_hotmart_eventos no tiene RLS activo (supabase/schema.sql)');
if (/revoke\s+execute\s+on\s+function\s+public\.aplicar_evento_hotmart\([^)]*\)\s+from\s+[^;]*\banon\b[^;]*\bauthenticated\b/.test(schema)) oks.push('aplicar_evento_hotmart sin EXECUTE para anon ni authenticated');
else fallos.push('aplicar_evento_hotmart no tiene REVOKE para anon y authenticated (supabase/schema.sql)');
const funciones = [...schema.matchAll(/create\s+or\s+replace\s+function\s+public\.(\w+)[\s\S]*?\$\$/g)];
const sinRuta = funciones.filter((m) => !/set\s+search_path\s*=\s*public\b/.test(m[0])).map((m) => m[1]);
if (!funciones.length) fallos.push('No encuentro funciones en supabase/schema.sql');
else if (sinRuta.length) fallos.push(`Funciones sin search_path fijo: ${sinRuta.join(', ')}`);
else oks.push(`Las ${funciones.length} funciones del esquema fijan search_path`);

// 8. .env.example lista cada variable que leen los archivos del servidor (con nombre, sin valor).
const variablesServidor = new Set();
for (const f of codigo.filter((f) => f.startsWith('lib/server/') || f.startsWith('app/api/'))) {
  for (const m of (leer(f) ?? '').matchAll(/valorEnv\(env,\s*'([A-Z0-9_]+)'\)/g)) variablesServidor.add(m[1]);
}
const ejemplo = leer('.env.example') ?? '';
const sinEjemplo = [...variablesServidor].filter((v) => !new RegExp(`^${v}=`, 'm').test(ejemplo));
if (sinEjemplo.length) fallos.push(`Faltan en .env.example: ${sinEjemplo.join(', ')}`);
else oks.push(`.env.example lista las ${variablesServidor.size} variables que lee el servidor`);

console.log('Gate de publicación de CotizaYa');
for (const m of oks) console.log(`  OK     ${m}`);
for (const m of fallos) console.log(`  FALLA  ${m}`);
if (fallos.length) {
  console.log(`\n${fallos.length} comprobación(es) sin cumplir. No publiques todavía.`);
  process.exit(1);
}
console.log('\nListo para publicar: todas las comprobaciones pasan.');
