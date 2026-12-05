// Capturas REALES de la app para la página de ventas: `node scripts/capturas-landing.mjs`.
// Antes: `npm run build` y `npx next start -p 3703` (o define CAPTURAS_BASE). Node muestra un aviso
// al importar lib/trabajos.ts (MODULE_TYPELESS_PACKAGE_JSON): es inofensivo.
// Escribe en public/capturas/, por cada oficio de lib/oficiosVenta.ts:
//   hoy-heroe-<slug>.webp   mitad de arriba de «Hoy» a 2× (780 × 979) para el héroe
//   revision-<slug>.png     revisión antes de crear la cotización
//   cotizacion-<slug>.png   la cotización como la recibe el cliente
//   hoy-<slug>.png          «Hoy» con cotizaciones en varios estados
// y una sola negocio.png. Los datos de muestra viven solo en un navegador aislado de este script.
// Sin correo ni teléfono de contacto: en la vitrina no debe verse un dato de muestra como correo@correo.com.
// Si a la vista queda «demo», «demostración» o «ejemplo», o el correo de muestra, la captura falla.
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { preciosDelOficio, tipoDeTrabajo, tiposDeOficio } from '../lib/trabajos.ts';

const BASE = (process.env.CAPTURAS_BASE ?? 'http://localhost:3703').replace(/\/$/, '');
const RAIZ = resolve(import.meta.dirname, '..');
const DIR = join(RAIZ, 'public', 'capturas');
const PROHIBIDO = /\b(demo\w*|demostraci\w*|ejemplo\w*)\b|correo@correo\.com/i;

// Debe coincidir con OFICIOS_VENTA (slug, oficio y tipoEjemplo) de lib/oficiosVenta.ts.
const fuente = readFileSync(join(RAIZ, 'lib', 'oficiosVenta.ts'), 'utf8');
const OFICIOS = [...fuente.matchAll(/slug: '([^']+)',\s*oficio: '([^']+)',[\s\S]*?tipoEjemplo: '([^']+)'/g)].map(([, slug, oficio, tipo]) => ({ slug, oficio, tipo }));
if (OFICIOS.length !== 3) throw new Error(`Se esperaban 3 oficios en lib/oficiosVenta.ts y hay ${OFICIOS.length}`);
const NEGOCIOS = { Electricista: 'Marco Eléctrico', Plomero: 'Plomería Ruiz', Pintor: 'Pinturas Andrea' };

const versionLegal = readFileSync(join(RAIZ, 'lib', 'legal.ts'), 'utf8').match(/version:\s*'([^']+)'/)?.[1] ?? '1.0';
const ahora = Date.now();
const haceDias = (d) => new Date(ahora - d * 86_400_000).toISOString();
const mes = new Date();
const mesCupo = `${mes.getFullYear()}-${String(mes.getMonth() + 1).padStart(2, '0')}`;
const IVA = 19; // Colombia, el país por defecto de la plantilla (lib/plantilla.ts).

let n = 0;
const id = () => `captura-${++n}`;
function cotizacion({ numero, cliente, tipo, estado, creada, cambio, conImpuesto = true }) {
  const items = tipo.conceptos.map((c) => ({ ...c, cantidad: 1 }));
  const subtotal = items.reduce((a, i) => a + i.precio, 0);
  const impuesto = conImpuesto ? Math.round(subtotal * IVA) / 100 : 0;
  const fechasEstado = { enviada: creada };
  if (estado !== 'enviada') fechasEstado.aceptada = cambio;
  if (estado === 'cobrada') fechasEstado.cobrada = cambio;
  return {
    id: id(), numero: `COT-${String(numero).padStart(4, '0')}`, clienteId: cliente.id, clienteNombre: cliente.nombre,
    items, subtotal, impuestoNombre: 'IVA', impuestoTasa: conImpuesto ? IVA : 0, impuesto, total: subtotal + impuesto,
    moneda: 'USD', vigenciaISO: new Date(Date.parse(creada) + 15 * 86_400_000).toISOString(), estado, fechaISO: creada, fechasEstado,
  };
}

/** Datos de muestra del oficio. `heroe`: una sola cotización enviada, sin impuesto, igual a la cifra del héroe. */
function datos(o, heroe) {
  const [rosa, pinos, carlos] = ['Doña Rosa', 'Taller Los Pinos', 'Carlos Méndez'].map((nombre) => ({ id: id(), nombre }));
  const tipos = tiposDeOficio(o.oficio);
  const ejemplo = tipoDeTrabajo(o.oficio, o.tipo);
  const otros = tipos.filter((t) => t.id !== ejemplo.id);
  const cotizaciones = heroe
    ? [cotizacion({ numero: 1, cliente: rosa, tipo: ejemplo, estado: 'enviada', creada: haceDias(0.1), conImpuesto: false })]
    : [
        cotizacion({ numero: 4, cliente: rosa, tipo: ejemplo, estado: 'enviada', creada: haceDias(0.05) }),
        cotizacion({ numero: 3, cliente: carlos, tipo: otros[1] ?? otros[0], estado: 'aceptada', creada: haceDias(2), cambio: haceDias(1) }),
        cotizacion({ numero: 2, cliente: pinos, tipo: otros[0], estado: 'enviada', creada: haceDias(5) }),
        cotizacion({ numero: 1, cliente: rosa, tipo: otros[0], estado: 'cobrada', creada: haceDias(3), cambio: haceDias(0.2) }),
      ];
  return {
    cotivak_demo_session: {
      email: 'persona@correo.com', oficio: o.oficio, trabajo: o.tipo, negocio: NEGOCIOS[o.oficio], onboardingCompleto: true,
      plan: 'anual', cotizacionesEsteMes: cotizaciones.length, ejemploVisto: true, mesCupo,
      consentimiento: { version: versionLegal, fechaISO: haceDias(10), terminos: true, datos: true },
    },
    cotivak_ajustes: { pais: 'CO', correoNegocio: '', telefonoNegocio: '' },
    cotivak_precios: preciosDelOficio(o.oficio).map((p) => ({ id: id(), ...p })),
    cotivak_clientes: [rosa, pinos, carlos],
    cotivak_cotizaciones: cotizaciones,
    cotivak_datos_semilla: '1',
  };
}

async function pagina(navegador, almacen, escala = 1) {
  const contexto = await navegador.newContext({
    viewport: { width: escala === 2 ? 390 : 375, height: escala === 2 ? 844 : 812 },
    deviceScaleFactor: escala, isMobile: true, hasTouch: true, reducedMotion: 'reduce', colorScheme: 'light',
    locale: 'es-CO', timezoneId: 'America/Bogota',
  });
  await contexto.addInitScript((a) => {
    for (const [k, v] of Object.entries(a)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, almacen);
  return { contexto, p: await contexto.newPage() };
}

async function lista(p, nombre) {
  await p.locator('h1, h2').first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  const malos = await p.evaluate((fuenteRe) => {
    const re = new RegExp(fuenteRe, 'i');
    const out = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      const r = t.parentElement?.getBoundingClientRect();
      if (r && r.bottom > 0 && r.top < innerHeight && re.test(t.textContent ?? '')) out.push(t.textContent.trim().slice(0, 80));
    }
    for (const c of document.querySelectorAll('input')) if (re.test(c.value)) out.push(`campo: ${c.value}`);
    return out;
  }, PROHIBIDO.source);
  if (malos.length) throw new Error(`${nombre}: texto que no debe verse: ${malos.join(' | ')}`);
}

// CAPTURAS_CHROMIUM: ruta de un Chromium ya instalado si el de Playwright no está descargado.
const navegador = await chromium.launch(process.env.CAPTURAS_CHROMIUM ? { executablePath: process.env.CAPTURAS_CHROMIUM } : {});
try {
  mkdirSync(DIR, { recursive: true });
  for (const o of OFICIOS) {
    // Héroe: mitad superior de Hoy a 2×.
    {
      const { contexto, p } = await pagina(navegador, datos(o, true), 2);
      await p.goto(`${BASE}/app`, { waitUntil: 'networkidle' });
      await lista(p, `hoy-heroe-${o.slug}`);
      const png = await p.screenshot({ animations: 'disabled', caret: 'hide' });
      await sharp(png).extract({ left: 0, top: 0, width: 780, height: 979 }).webp({ quality: 86 }).toFile(join(DIR, `hoy-heroe-${o.slug}.webp`));
      await contexto.close();
    }
    const almacen = datos(o, false);
    const { contexto, p } = await pagina(navegador, almacen);
    const tomar = async (archivo) => {
      // Siempre desde arriba: al pulsar un botón la página puede quedar desplazada.
      await p.evaluate(() => window.scrollTo(0, 0));
      await lista(p, archivo);
      await p.screenshot({ path: join(DIR, archivo), animations: 'disabled', caret: 'hide' });
      console.log(`OK  public/capturas/${archivo}`);
    };

    await p.goto(`${BASE}/app`, { waitUntil: 'networkidle' });
    await tomar(`hoy-${o.slug}.png`);

    await p.goto(`${BASE}/app/cotizacion/${almacen.cotivak_cotizaciones[0].id}`, { waitUntil: 'networkidle' });
    await tomar(`cotizacion-${o.slug}.png`);

    await p.goto(`${BASE}/app/escribir`, { waitUntil: 'networkidle' });
    for (const c of tipoDeTrabajo(o.oficio, o.tipo).conceptos) await p.getByRole('button', { name: `Agregar ${c.nombre}`, exact: true }).click();
    await p.locator('#cliente').fill('Doña Rosa');
    await p.getByRole('button', { name: 'Revisar cotización' }).click();
    await tomar(`revision-${o.slug}.png`);

    if (o === OFICIOS[0]) {
      await p.goto(`${BASE}/app/negocio`, { waitUntil: 'networkidle' });
      await tomar('negocio.png');
    }
    await contexto.close();
  }
} finally {
  await navegador.close();
}
