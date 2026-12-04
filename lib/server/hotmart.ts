// Webhook de Hotmart: toda la lógica. La ruta app/api/hotmart/route.ts solo la llama.
// Orden: sin configuración → 503 (no se hace ninguna llamada); token distinto → 401 (comparación en tiempo
// constante); cuerpo que no es JSON → 400; eventos que no cambian un plan → 200 "ignorado"; el resto pasa por
// la función SQL aplicar_evento_hotmart, la única que cambia un plan. Si la base falla → 500 y Hotmart reintenta.
import { createHash, timingSafeEqual } from 'node:crypto';
import { respuestaJson, urlSupabase, valorEnv, type Entorno } from './comun';

/** [VERIFICAR] Cabecera donde Hotmart envía el hottok (X-Hotmart-Hottok). Confírmalo en la documentación de tu versión del webhook. */
const CABECERA_TOKEN = 'x-hotmart-hottok';
/** Eventos que cambian un plan. Cualquier otro se responde 200 "ignorado". [VERIFICAR] nombres exactos en Hotmart. */
const EVENTOS_DE_PLAN = new Set(['PURCHASE_APPROVED', 'PURCHASE_REFUNDED', 'SUBSCRIPTION_CANCELLATION']);
/** [VERIFICAR] Rutas del evento de Hotmart (webhook v2). Confírmalas con un evento de prueba real. */
const RUTA_ID = 'id';
const RUTA_PRODUCTO = 'data.product.id';
const RUTA_TRANSACCION = 'data.purchase.transaction';
const RUTAS_CORREO = ['data.buyer.email', 'data.subscriber.email', 'data.subscription.subscriber.email'];
const TIEMPO_MAX_MS = 8_000;

export type Plan = 'gratis' | 'mensual' | 'anual';
type Estado = 'aplicado' | 'pendiente' | 'repetido';
type Registro = Record<string, unknown>;

export interface ConfigHotmart {
  hottok: string;
  urlSupabase: string;
  claveServicio: string;
  productoAnual?: string;
  productoMensual?: string;
}

/** Configuración completa o null. Hacen falta el hottok, Supabase con clave de servicio y al menos un producto de Hotmart. */
export function configHotmart(env: Entorno): ConfigHotmart | null {
  const hottok = valorEnv(env, 'HOTMART_HOTTOK');
  const url = urlSupabase(env);
  const claveServicio = valorEnv(env, 'SUPABASE_SERVICE_ROLE_KEY');
  const productoAnual = valorEnv(env, 'HOTMART_PRODUCTO_ANUAL');
  const productoMensual = valorEnv(env, 'HOTMART_PRODUCTO_MENSUAL');
  if (!hottok || !url || !claveServicio || (!productoAnual && !productoMensual)) return null;
  return { hottok, urlSupabase: url, claveServicio, productoAnual, productoMensual };
}

/** Compara el SHA-256 de ambos valores: siempre 32 bytes, así timingSafeEqual no depende de la longitud del token. */
export function tokenCorrecto(recibido: string | null, esperado: string): boolean {
  const a = createHash('sha256').update(recibido ?? '', 'utf8').digest();
  const b = createHash('sha256').update(esperado, 'utf8').digest();
  return timingSafeEqual(a, b);
}

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** Texto (o número) en una ruta tipo "data.product.id". undefined si no existe. */
function enRuta(origen: unknown, ruta: string): string | undefined {
  let actual: unknown = origen;
  for (const clave of ruta.split('.')) {
    if (!esRegistro(actual)) return undefined;
    actual = actual[clave];
  }
  if (typeof actual === 'string') return actual.trim() || undefined;
  if (typeof actual === 'number' && Number.isFinite(actual)) return String(actual);
  return undefined;
}

function correoDelComprador(evento: Registro): string | undefined {
  for (const ruta of RUTAS_CORREO) {
    const correo = enRuta(evento, ruta)?.toLowerCase();
    if (correo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return correo;
  }
  return undefined;
}

/** Plan que resulta de un evento. Solo cuentan los productos configurados: otro producto de la cuenta se ignora. */
export function planDelEvento(tipo: string, producto: string | undefined, cfg: Pick<ConfigHotmart, 'productoAnual' | 'productoMensual'>): Plan | null {
  if (!producto) return null;
  const delProducto: Plan | null = producto === cfg.productoAnual ? 'anual' : producto === cfg.productoMensual ? 'mensual' : null;
  if (!delProducto) return null;
  return tipo === 'PURCHASE_APPROVED' ? delProducto : 'gratis';
}

/** Llama a la función SQL con la clave de servicio. Cualquier fallo (red, HTTP, respuesta rara) lanza. */
async function aplicarEvento(
  cfg: ConfigHotmart,
  fetchImpl: typeof fetch,
  evento: { clave: string; tipo: string; plan: Plan; correo: string; transaccion: string | undefined },
): Promise<Estado> {
  const res = await fetchImpl(`${cfg.urlSupabase}/rest/v1/rpc/aplicar_evento_hotmart`, {
    method: 'POST',
    headers: {
      apikey: cfg.claveServicio,
      Authorization: `Bearer ${cfg.claveServicio}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      p_clave: evento.clave,
      p_tipo: evento.tipo,
      p_plan: evento.plan,
      p_correo: evento.correo,
      p_transaccion: evento.transaccion ?? null,
    }),
    signal: AbortSignal.timeout(TIEMPO_MAX_MS),
  });
  if (!res.ok) throw new Error(`Supabase respondió ${res.status}`);
  const valor: unknown = await res.json();
  if (valor === 'aplicado' || valor === 'pendiente' || valor === 'repetido') return valor;
  throw new Error('respuesta inesperada de aplicar_evento_hotmart');
}

/** Procesa una petición del webhook. `fetchImpl` se inyecta en las pruebas; en producción es fetch. */
export async function procesarHotmart(req: Request, env: Entorno, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const cfg = configHotmart(env);
  if (!cfg) return respuestaJson(503, { error: 'Webhook de Hotmart sin configurar.' });
  if (!tokenCorrecto(req.headers.get(CABECERA_TOKEN), cfg.hottok)) return respuestaJson(401, { error: 'No autorizado.' });

  const evento: unknown = await req.json().catch(() => undefined);
  if (!esRegistro(evento)) return respuestaJson(400, { error: 'Cuerpo inválido.' });

  const tipo = typeof evento.event === 'string' ? evento.event : '';
  if (!EVENTOS_DE_PLAN.has(tipo)) return respuestaJson(200, { estado: 'ignorado' });

  const plan = planDelEvento(tipo, enRuta(evento, RUTA_PRODUCTO), cfg);
  if (!plan) return respuestaJson(200, { estado: 'ignorado' });

  const transaccion = enRuta(evento, RUTA_TRANSACCION);
  // Clave de idempotencia: el id del evento; si no lo trae, el tipo más la transacción.
  const clave = enRuta(evento, RUTA_ID) ?? (transaccion ? `${tipo}:${transaccion}` : undefined);
  if (!clave) return respuestaJson(400, { error: 'Evento sin identificador.' });
  const correo = correoDelComprador(evento);
  if (!correo) return respuestaJson(400, { error: 'Evento sin correo del comprador.' });

  try {
    const estado = await aplicarEvento(cfg, fetchImpl, { clave, tipo, plan, correo, transaccion });
    return respuestaJson(200, { estado });
  } catch {
    // Sin detalle: ni el correo ni la respuesta de la base salen en la respuesta ni en el registro.
    console.error(`[hotmart] no se pudo registrar el evento ${tipo}`);
    return respuestaJson(500, { error: 'No se pudo registrar el evento. Hotmart lo reintentará.' });
  }
}
