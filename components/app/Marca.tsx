// Marca de la app. Dos piezas, ambas en código (SVG), recoloreables con los tokens:
//  · <Marca>  — el icono de Cotivak: hoja con esquina naranja, rayo y círculo con ✓ (el mismo de app/icon.svg).
//    Original elegido por el dueño: public/marca/cotivak-logo-original.png.
//  · <Logo>   — el logotipo: el nombre (NOMBRE_APP) en la tipografía display. <LetraY> queda disponible pero ya no se usa.
// Para usar tu propio logo, cambia estas dos piezas (o pasa `logo` a Hero/FooterLegal).

import { NOMBRE_APP } from '@/lib/plantilla';

const PAPEL = '#F6F1E9';
const TINTA = '#1B1713';
const NARANJA = '#E8590C';

export function Marca({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect x="2.5" y="2.5" width="59" height="59" rx="15" fill={PAPEL} stroke={TINTA} strokeWidth="3.5" />
      <path d="M17.5 9.5h17L47 22v26.5a3 3 0 0 1-3 3H17.5a3 3 0 0 1-3-3v-36a3 3 0 0 1 3-3z" fill="none" stroke={TINTA} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M35.5 12.5v7.5a2 2 0 0 0 2 2h7.5z" fill={NARANJA} />
      <path d="M20.5 19h10.5M20.5 25.5h10.5" stroke={TINTA} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M23.5 28 9 47.5h12L15 57.5 35.5 36.5H25.5L32 28z" fill={NARANJA} stroke={PAPEL} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="44.5" cy="46" r="11" fill={TINTA} stroke={PAPEL} strokeWidth="2.5" />
      <path d="M39.3 46.3l3.6 3.6 6.8-7" fill="none" stroke={PAPEL} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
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
        <span>{NOMBRE_APP}</span>
      </span>
    </span>
  );
}
