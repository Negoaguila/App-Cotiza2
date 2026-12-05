import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Flujo principal de Cotivak de punta a punta, en el navegador, sin servicios reales.
// La sesión de demostración se siembra en localStorage (igual que la app en modo local).

const NEGOCIO = {
  cotivak_demo_session: JSON.stringify({
    email: 'demo@cotivak.test',
    oficio: 'Electricista',
    negocio: 'Eléctrica Demo',
    onboardingCompleto: true,
    plan: 'gratis',
    cotizacionesEsteMes: 0,
    ejemploVisto: true,
  }),
  cotivak_datos_semilla: '1',
  cotivak_precios: JSON.stringify([
    { id: 'p1', nombre: 'Cambio de tomacorriente', precio: 25000 },
    { id: 'p2', nombre: 'Mano de obra', precio: 120000 },
  ]),
  cotivak_clientes: '[]',
  cotivak_cotizaciones: '[]',
};

// Una cotización de ejemplo, como la deja la app al entrar por primera vez.
const CON_EJEMPLO = {
  ...NEGOCIO,
  cotivak_clientes: JSON.stringify([{ id: 'c1', nombre: 'Doña Rosa', ejemplo: true }]),
  cotivak_cotizaciones: JSON.stringify([
    {
      id: 'cot-ejemplo-1',
      numero: 'COT-0001',
      clienteId: 'c1',
      clienteNombre: 'Doña Rosa',
      items: [{ nombre: 'Mano de obra', precio: 120, cantidad: 1 }],
      subtotal: 120,
      impuestoNombre: 'IVA',
      impuestoTasa: 0,
      impuesto: 0,
      total: 120,
      moneda: 'USD',
      vigenciaISO: new Date(Date.now() + 15 * 86_400_000).toISOString(),
      estado: 'enviada',
      fechaISO: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      fechasEstado: { enviada: new Date(Date.now() - 3 * 86_400_000).toISOString() },
      ejemplo: true,
    },
  ]),
};

async function abrirCon(page: Page, datos: Record<string, string>) {
  // Se siembra una sola vez por pestaña: así una recarga conserva lo que la persona hizo.
  await page.addInitScript((inicial) => {
    if (!sessionStorage.getItem('e2e-sembrado')) {
      for (const [k, v] of Object.entries(inicial)) localStorage.setItem(k, v);
      sessionStorage.setItem('e2e-sembrado', '1');
    }
  }, datos);
}

// Momento "ajá": la primera cotización se crea en el onboarding, llega al paywall con el contador
// y sigue en Hoy hasta que la persona pone el nombre de su cliente. Sin errores de consola, axe en cada pantalla.
for (const modo of ['light', 'dark'] as const) test(`primer uso: onboarding → primera cotización → paywall → Hoy → nombre del cliente (${modo})`, async ({ page }) => {
  const errores: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });
  page.on('pageerror', (e) => errores.push(e.message));
  // Con movimiento reducido las entradas aparecen de golpe: axe no mide el contraste de texto a medio fundir.
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: modo });

  const axeGraves = async (ruta: string) => {
    // Espera a que termine el fundido de entrada: axe no debe medir texto a medio aparecer.
    await page.waitForTimeout(500);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    const graves = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(graves.map((v) => v.id), ruta).toEqual([]);
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(desborde, `${ruta} sin desborde a 375 px`).toBeLessThanOrEqual(0);
  };

  await page.goto('/registro?plan=anual');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Tu correo').fill('persona@ejemplo.test');
  await page.getByLabel(/Acepto los/).check();
  await page.getByLabel(/Autorizo el tratamiento/).check();
  await page.getByRole('button', { name: 'Crear mi cuenta gratis' }).click();
  await expect(page).toHaveURL(/\/onboarding/);

  // 1. Promesa y oficio
  await expect(page.getByRole('heading', { level: 1 })).toContainText('en pocos minutos');
  await axeGraves('/onboarding oficio');
  await page.getByRole('button', { name: 'Electricista', exact: true }).click();

  // 2. Tipo de trabajo (compromiso)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('cotizas más');
  await page.getByRole('radio', { name: /Instalación/ }).click();
  await axeGraves('/onboarding trabajo');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();

  // 3. Momento ajá: la cotización se arma y se guarda
  await expect(page.getByRole('heading', { level: 1 })).toContainText('primera cotización');
  await page.getByLabel('Nombre de tu negocio (opcional)').fill('Eléctrica Demo');
  await axeGraves('/onboarding cotización');
  await page.getByRole('button', { name: 'Guardar mi primera cotización' }).click();
  await expect(page.getByText('Guardada como ejemplo. Ajusta los precios y añade el cliente antes de compartirla.')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();

  // 4. Objeciones y paywall
  await expect(page.getByRole('heading', { level: 1 })).toContainText('elegir un plan');
  await axeGraves('/onboarding objeciones');
  await page.getByRole('button', { name: 'Ver mis planes' }).click();
  await expect(page).toHaveURL(/\/paywall/);
  await expect(page.getByText('1 de 3 usadas')).toBeVisible();
  await axeGraves('/paywall');

  // Seguir gratis y volver a Hoy: la cotización sigue ahí, con el cliente por definir.
  await page.getByRole('button', { name: /Ahora no/ }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole('heading', { name: 'Cotizaciones recientes' })).toBeVisible();
  await expect(page.getByText('COT-0001 · Enviada')).toBeVisible();
  await axeGraves('/app con primera cotización');

  await page.getByRole('link', { name: /Cliente por definir/ }).click();
  await expect(page.getByRole('heading', { name: 'Falta el nombre de tu cliente' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Compartir por WhatsApp' })).toBeDisabled();

  await page.getByLabel('Nombre del cliente').fill('Doña Rosa');
  await page.getByRole('button', { name: 'Guardar nombre' }).click();
  await expect(page.getByText('Cliente guardado: Doña Rosa')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Falta el nombre de tu cliente' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Compartir por WhatsApp' })).toBeEnabled();

  // La cotización se conserva al recargar.
  await page.reload();
  await expect(page.getByText('Doña Rosa').first()).toBeVisible();
  expect(errores, 'errores de consola en el recorrido').toEqual([]);
});

test('la landing lleva al registro y el registro pide los dos consentimientos', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cotiza el trabajo');
  await page.getByRole('link', { name: 'Armar mi primera cotización' }).first().click();
  await expect(page).toHaveURL(/\/registro\?plan=anual/);

  // Espera a que React termine de cargar: un clic antes de hidratar no ejecuta el envío.
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Tu correo').fill('persona@ejemplo.test');
  await page.getByRole('button', { name: 'Crear mi cuenta gratis' }).click();
  await expect(page.getByText('Para crear tu cuenta, acepta los términos')).toBeVisible();

  await page.getByLabel(/Acepto los/).check();
  await page.getByLabel(/Autorizo el tratamiento/).check();
  await page.getByRole('button', { name: 'Crear mi cuenta gratis' }).click();
  await expect(page).toHaveURL(/\/onboarding/);
});

test('se crea una cotización, se marca como cobrada y el estado sobrevive a una recarga', async ({ page }) => {
  await abrirCon(page, NEGOCIO);
  await page.goto('/app');
  await expect(page.getByText('Tu primera cotización está a un dictado')).toBeVisible();

  await page.getByRole('link', { name: 'Escribir', exact: true }).click();
  await page.getByLabel('¿Para quién es?').fill('Don Carlos');
  await page.getByRole('button', { name: 'Agregar Cambio de tomacorriente' }).click();
  await page.getByRole('button', { name: 'Revisar cotización' }).click();
  await page.getByRole('button', { name: /Crear cotización/ }).click();

  await expect(page).toHaveURL(/\/app\/cotizacion\/[^/]+$/);
  await expect(page.getByText('Así la recibe tu cliente')).toBeVisible();

  await page.getByRole('group', { name: 'Cambiar estado de la cotización' }).getByRole('button', { name: 'Cobrada' }).click();
  await expect(page.getByRole('button', { name: 'Cobrada' })).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Cobrada' })).toHaveAttribute('aria-pressed', 'true');
});

test('los datos de ejemplo se ven marcados en Hoy, en clientes y en la cotización', async ({ page }) => {
  await abrirCon(page, CON_EJEMPLO);
  await page.goto('/app');
  await expect(page.getByText('Las cifras incluyen una cotización de ejemplo')).toBeVisible();
  await expect(page.getByText('Ejemplo', { exact: true }).first()).toBeVisible();

  await page.goto('/app/cotizacion/cot-ejemplo-1');
  await expect(page.getByText('Ejemplo', { exact: true })).toBeVisible();
});

test('el seguimiento por WhatsApp queda anotado y sobrevive a una recarga', async ({ page }) => {
  // WhatsApp solo se abre: la prueba no debe salir a internet.
  await page.context().route(/wa\.me|whatsapp\.com/, (ruta) => ruta.abort());
  await abrirCon(page, CON_EJEMPLO);
  await page.goto('/app/cotizacion/cot-ejemplo-1');
  await page.getByRole('button', { name: 'Escribir seguimiento' }).click();
  await expect(page.getByText(/WhatsApp abierto el/)).toBeVisible();

  await page.reload();
  await expect(page.getByText(/WhatsApp abierto el/)).toBeVisible();
});

test('Hoy sin cotizaciones muestra el estado vacío con su acción', async ({ page }) => {
  await abrirCon(page, NEGOCIO);
  await page.goto('/app');
  await expect(page.getByText('Tu primera cotización está a un dictado')).toBeVisible();
  await expect(page.getByRole('link', { name: /Dictar cotización/ })).toBeVisible();
});

for (const modo of ['light', 'dark'] as const) {
  test(`Hoy, la landing y la cotización no tienen fallos de accesibilidad graves (${modo})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modo, reducedMotion: 'reduce' });
    await abrirCon(page, CON_EJEMPLO);
    for (const ruta of ['/', '/app', '/app/cotizacion/cot-ejemplo-1']) {
      await page.goto(ruta);
      await page.waitForLoadState('load');
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      const graves = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(graves.map((v) => v.id), `${ruta} (${modo})`).toEqual([]);
      const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(desborde, `${ruta} sin desborde a 375 px`).toBeLessThanOrEqual(0);
    }
  });
}

test('la página de plomeros habla de plomería y deja el oficio marcado al empezar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/plomeros');
  await expect(page.getByText('Para plomeros que cotizan en la obra')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cotiza el arreglo');
  await page.locator('#cta-hero').click();
  await expect(page).toHaveURL(/\/registro\?plan=anual&oficio=Plomero/);
  await page.getByLabel('Tu correo').fill('plomero@ejemplo.test');
  await page.getByLabel(/Acepto los/).check();
  await page.getByLabel(/Autorizo el tratamiento/).check();
  await page.getByRole('button', { name: 'Crear mi cuenta gratis' }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  await expect(page.getByRole('button', { name: 'Plomero', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Electricista', exact: true })).toHaveAttribute('aria-pressed', 'false');
});
