// Capturas del pack de CotizaYa: `node scripts/capturas-pack.mjs`.
// Toma tres JPG de 390 × 844 px desde la app ya compilada (`npm run build` y luego `next start -p 3702`):
//   <slug>-1-venta.jpg        primer pliegue de la landing
//   <slug>-2-onboarding.jpg   primera pantalla del onboarding
//   <slug>-3-app.jpg          pantalla principal (Hoy) con los datos de muestra
// Reglas: reducción de movimiento; los avisos con data-captura="oculto" se ocultan SOLO en este script
// (la app los sigue mostrando); si queda visible alguna palabra demo, demostración o ejemplo, la captura falla.
// Variables opcionales: CAPTURAS_BASE (por defecto http://localhost:3702) y CAPTURAS_DIR (carpeta de salida,
// por defecto ../../pulido-capturas/<slug>-pack respecto a la raíz del proyecto).
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const SLUG = 'cotizaya';
const BASE = (process.env.CAPTURAS_BASE ?? 'http://localhost:3702').replace(/\/$/, '');
const RAIZ = resolve(import.meta.dirname, '..');
const DIR = resolve(process.env.CAPTURAS_DIR ?? join(RAIZ, '..', '..', 'pulido-capturas', `${SLUG}-pack`));
const VENTANA = { width: 390, height: 844 };
const OCULTAR_AVISOS = '[data-captura="oculto"]{display:none!important}';
const PALABRAS_PROHIBIDAS = '\\b(demo\\w*|demostraci\\w*|ejemplo\\w*)\\b';

// Misma versión legal que la app (lib/legal.ts) para que la cuenta de muestra sea coherente.
const versionLegal = readFileSync(join(RAIZ, 'lib', 'legal.ts'), 'utf8').match(/version:\s*'([^']+)'/)?.[1] ?? '1.0';
const hoy = new Date();
const mesCupo = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
const cuenta = {
  email: 'persona@correo.com',
  negocio: 'Electricidad Norte',
  plan: 'gratis',
  cotizacionesEsteMes: 0,
  mesCupo,
  ejemploVisto: false,
  consentimiento: { version: versionLegal, fechaISO: hoy.toISOString(), terminos: true, datos: true },
};

const escenas = [
  { archivo: `${SLUG}-1-venta.jpg`, ruta: '/', sesion: null },
  { archivo: `${SLUG}-2-onboarding.jpg`, ruta: '/onboarding', sesion: { ...cuenta, oficio: '', onboardingCompleto: false } },
  { archivo: `${SLUG}-3-app.jpg`, ruta: '/app', sesion: { ...cuenta, oficio: 'Electricista', onboardingCompleto: true } },
];

// Texto visible dentro del encuadre de la captura que contenga una palabra prohibida.
async function palabrasProhibidasVisibles(pagina) {
  return pagina.evaluate((fuente) => {
    const re = new RegExp(fuente, 'i');
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const visible = (el) => {
      if (!el || el.closest('[data-captura="oculto"]')) return false;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) return false;
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0;
    };
    const hallazgos = [];
    const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = recorrido.nextNode(); n; n = recorrido.nextNode()) {
      const texto = n.textContent?.trim();
      if (texto && re.test(texto) && visible(n.parentElement)) hallazgos.push(texto.slice(0, 80));
    }
    for (const campo of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
      if (re.test(campo.placeholder) && visible(campo)) hallazgos.push(`placeholder: ${campo.placeholder}`);
    }
    return hallazgos;
  }, PALABRAS_PROHIBIDAS);
}

const navegador = await chromium.launch();
try {
  mkdirSync(DIR, { recursive: true });
  for (const escena of escenas) {
    const contexto = await navegador.newContext({
      viewport: VENTANA,
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      colorScheme: 'light',
      locale: 'es-CO',
      timezoneId: 'America/Bogota',
    });
    try {
      if (escena.sesion) {
        // Cuenta de muestra solo en este contexto aislado: nunca en la sesión real del navegador.
        await contexto.addInitScript((sesion) => {
          window.localStorage.setItem('cotizaya_demo_session', JSON.stringify(sesion));
        }, escena.sesion);
      }
      const pagina = await contexto.newPage();
      await pagina.goto(BASE + escena.ruta, { waitUntil: 'networkidle' });
      await pagina.locator('h1').first().waitFor();
      await pagina.evaluate(() => document.fonts.ready);
      // Las imágenes diferidas fuera del encuadre no se cargan hasta hacer scroll: no cuentan para la captura.
      await pagina.waitForFunction(() =>
        [...document.images].every((img) => {
          const r = img.getBoundingClientRect();
          const enEncuadre = r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
          return !enEncuadre || img.complete;
        }),
      );
      await pagina.addStyleTag({ content: OCULTAR_AVISOS });
      const prohibidas = await palabrasProhibidasVisibles(pagina);
      if (prohibidas.length) {
        throw new Error(`${escena.archivo}: texto prohibido a la vista: ${prohibidas.join(' | ')}`);
      }
      const ruta = join(DIR, escena.archivo);
      await pagina.screenshot({ path: ruta, type: 'jpeg', quality: 92, animations: 'disabled', caret: 'hide' });
      console.log(`OK  ${ruta}`);
    } finally {
      await contexto.close();
    }
  }
} finally {
  await navegador.close();
}
