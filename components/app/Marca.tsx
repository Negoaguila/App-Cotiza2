// Marca de la app. Dos piezas, ambas en código (SVG), recoloreables con los tokens:
//  · <Marca>  — el icono: cuadro naranja con el rayo (el mismo de app/icon.svg).
//  · <Logo>   — el logotipo: «COTIZA» en la tipografía display y una «Y» propia cuyo tallo es el rayo.
// Para usar tu propio logo, cambia estas dos piezas (o pasa `logo` a Hero/FooterLegal).

import { NOMBRE_APP } from '@/lib/plantilla';

export function Marca({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect width="64" height="64" rx="14" fill="#E8590C" />
      <path d="M36 9 18 36h13l-4 19 19-27H33z" fill="#1B1713" />
    </svg>
  );
}

/** La «Y» del logotipo: dos brazos de tinta y un tallo en forma de rayo (naranja). Alto = altura de mayúscula. */
export function LetraY({ alto = 24, className = '' }: { alto?: number; className?: string }) {
  return (
    <svg
      height={alto}
      viewBox="0 0 36 46"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      style={{ width: (alto * 36) / 46, overflow: 'visible' }}
    >
      {/* brazos: pesan como los trazos de la tipografía */}
      <path d="M0 0h10l13.5 22h-9.5z" fill="currentColor" />
      <path d="M36 0H26L12.5 22H22z" fill="currentColor" />
      {/* tallo en rayo */}
      <path className="cy-destello" d="M12.5 20h11l-3.6 10.5H26L11.5 46l4-14.5H9.5z" fill="var(--accent)" />
    </svg>
  );
}

/** Logotipo completo. `tamano` es el tamaño de la tipografía en px; el icono es opcional. */
export function Logo({
  tamano = 22,
  icono = false,
  className = '',
  claseIcono = '',
}: {
  tamano?: number;
  icono?: boolean;
  className?: string;
  /** Clases extra solo para el icono (p. ej. ocultarlo en pantallas muy estrechas). */
  claseIcono?: string;
}) {
  return (
    <span
      role="img"
      aria-label={NOMBRE_APP}
      className={`inline-flex items-center gap-2 text-[var(--text-primary)] ${className}`}
      style={{ fontSize: tamano }}
    >
      {icono && <Marca size={Math.round(tamano * 1.15)} className={claseIcono} />}
      <span aria-hidden="true" className="inline-flex items-baseline gap-[0.02em] font-extrabold uppercase leading-none tracking-[0.01em] [font-family:var(--font-display)]">
        <span>Cotiza</span>
        <LetraY alto={tamano * 1.0} className="-ml-[0.05em]" />
      </span>
    </span>
  );
}
