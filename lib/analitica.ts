// Punto único para medir el uso. La plantilla NO trae analítica: `registrarEvento` no hace nada hasta
// que el comprador (1) active NEXT_PUBLIC_ANALITICA_ACTIVA=1 (aviso de cookies), (2) elija su herramienta
// (Plausible, PostHog, Vercel Analytics…) y (3) asigne `proveedor` abajo. Solo se envía con consentimiento.
// Eventos que ya se emiten: registro_creado, onboarding_paso, onboarding_completado, plan_elegido, cotizacion_creada, seguimiento_abierto.
// No envíes nombres, teléfonos ni contenido de cotizaciones: solo el nombre del evento y datos agregados.

import { analiticaPermitida } from '@/components/legal/AvisoCookies';

type Props = Record<string, string | number | boolean>;

export const proveedor: {
  enviar: ((evento: string, props?: Props) => void) | null;
  /** Reporte de errores (Sentry, Vercel…): se llama desde app/error.tsx y app/app/error.tsx. */
  error: ((e: Error) => void) | null;
} = { enviar: null, error: null };

export function reportarError(e: Error): void {
  try {
    proveedor.error?.(e);
  } catch {
    /* reportar nunca debe romper la pantalla de error */
  }
}

export function registrarEvento(evento: string, props?: Props): void {
  if (typeof window === 'undefined' || !analiticaPermitida()) return;
  try {
    proveedor.enviar?.(evento, props);
  } catch {
    /* medir nunca debe romper la app */
  }
}
