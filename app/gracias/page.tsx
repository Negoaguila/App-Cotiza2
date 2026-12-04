import type { Metadata } from 'next';
import Link from 'next/link';
import { NOMBRE_APP } from '@/lib/plantilla';

export const metadata: Metadata = {
  title: `Tu pago — ${NOMBRE_APP}`,
  description: 'Vuelves desde el pago. Esta página no confirma pagos por sí sola.',
  robots: { index: false, follow: false },
};

// Hotmart devuelve aquí a la persona tras el pago (configura esta URL en tu producto).
// Mientras no exista el webhook de app/api/hotmart/route.ts, esta página NO confirma pagos
// ni activa el plan: no cambies el texto a "pago confirmado" hasta que el webhook lo haga.
export default function Gracias() {
  return (
    <main className="plano flex min-h-dvh flex-col items-center justify-center bg-[var(--bg)] px-5 py-10 text-center text-[var(--text-primary)] [font-family:var(--font-body)]">
      <h1 className="text-balance text-[28px] font-bold leading-[1.1] [font-family:var(--font-display)]">
        Volviste desde el pago
      </h1>
      <p className="mt-3 max-w-[36ch] text-[16px] leading-snug text-[var(--text-secondary)]">
        Tu plan todavía no se activa desde aquí: la confirmación automática del pago no está conectada en esta versión.
        Mientras tanto sigues con el plan gratis.
      </p>
      <div className="mt-8 flex w-full max-w-[320px] flex-col gap-3">
        <Link href="/app" className="flex h-14 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)]">
          Ir a mi panel
        </Link>
        <Link href="/" className="flex h-12 items-center justify-center text-[16px] font-semibold text-[var(--accent-text)]">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
