import { defineConfig } from '@playwright/test';

// Pruebas e2e del flujo principal (carpeta e2e/). Corren contra el build de producción:
// `npm run e2e` compila y arranca la app en el puerto E2E_PUERTO (3123 por defecto).
// Si ya tienes la app corriendo, apunta E2E_BASE_URL a ella y no se compila de nuevo.
const puerto = Number(process.env.E2E_PUERTO ?? 3123);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${puerto}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL,
    // Teléfono típico: 375 × 812, táctil. Las pruebas de escritorio no son parte del programa.
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'movil-chromium', use: { browserName: 'chromium' } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run build && npx next start -p ${puerto}`,
        url: baseURL,
        // No se reutiliza un servidor ajeno en ese puerto: si está ocupado, falla con un aviso claro.
        reuseExistingServer: false,
        timeout: 300_000,
      },
});
