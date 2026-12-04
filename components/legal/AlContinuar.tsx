import Link from 'next/link';

/** Línea legal bajo el botón principal del paywall, el onboarding y el ingreso. */
export function AlContinuar({ className = '' }: { className?: string }) {
  // Cada enlace ocupa una fila de 44 px (área táctil) y las filas no se pisan entre sí al envolver.
  const enlace = 'inline-flex min-h-11 items-center px-1 font-semibold text-[var(--accent-text)] underline underline-offset-4';
  return (
    <div className={`flex flex-wrap items-center justify-center gap-x-1 text-center text-[16px] leading-snug text-[var(--text-secondary)] ${className}`}>
      <span>Al continuar aceptas</span>
      <Link href="/privacidad" className={enlace}>Privacidad</Link>
      <span aria-hidden="true">·</span>
      <Link href="/terminos" className={enlace}>Términos</Link>
      <span aria-hidden="true">·</span>
      <Link href="/reembolsos" className={enlace}>Reembolsos</Link>
    </div>
  );
}
