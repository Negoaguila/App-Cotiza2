// Ilustraciones de la plantilla: geométricas, duotono (tinta + acento), hechas en SVG con los
// tokens de color — cambian solas con el tema claro/oscuro y con tu paleta. Comparten el ADN de
// la marca: esquina inferior-izquierda cortada, trazo grueso y el rayo como remate.
//
// Para cambiar de oficio o añadir uno: agrega una función aquí y regístrala en `OFICIOS_ILUSTRADOS`.

import type { ReactNode } from 'react';

const INK = 'var(--text-primary)';
const SUP = 'var(--surface)';
const ACC = 'var(--accent)';
const TINT = 'color-mix(in oklab, var(--accent) 20%, var(--surface))';
const TRAZO = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

function Lienzo({ children, className = 'block size-full', titulo }: { children: ReactNode; className?: string; titulo?: string }) {
  return (
    <svg viewBox="0 0 160 120" role={titulo ? 'img' : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true} className={className} fill="none">
      {/* disco suave y marcas de esquina de plano técnico */}
      <circle cx="80" cy="60" r="52" fill={ACC} opacity="0.09" />
      <path d="M6 14V6h8M154 14V6h-8M6 106v8h8M154 106v8h-8" stroke={INK} strokeWidth="1.5" opacity="0.28" />
      {children}
    </svg>
  );
}

const Rayo = ({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) => (
  <path d="M10 0 0 20h7l-3 14L18 12h-8z" transform={`translate(${x} ${y}) scale(${s})`} fill={ACC} stroke={INK} strokeWidth={2.2 / s} strokeLinejoin="round" />
);

/* ───────── Oficios ───────── */

function Electricista({ titulo }: { titulo?: string }) {
  return (
    <Lienzo titulo={titulo}>
      <path d="M12 98C28 98 28 70 46 70" {...TRAZO} />
      <circle cx="12" cy="98" r="5" fill={ACC} stroke={INK} strokeWidth="2.5" />
      <path d="M46 18H116V102H60L46 88Z" fill={SUP} {...TRAZO} />
      {[58, 76, 94].map((x, i) => (
        <g key={x}>
          <rect x={x} y="32" width="14" height="30" rx="2" fill={i === 1 ? ACC : TINT} {...TRAZO} strokeWidth="2.5" />
          <rect x={x + 3} y={i === 1 ? 35 : 49} width="8" height="9" rx="1" fill={SUP} stroke={INK} strokeWidth="2" />
        </g>
      ))}
      <path d="M58 76H104M58 86H90" stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
      <Rayo x={118} y={14} s={1.25} />
    </Lienzo>
  );
}

function Plomero({ titulo }: { titulo?: string }) {
  return (
    <Lienzo titulo={titulo}>
      <path d="M16 62H98V24H118V82H16Z" fill={TINT} {...TRAZO} />
      <rect x="92" y="16" width="32" height="9" rx="2" fill={SUP} {...TRAZO} strokeWidth="2.5" />
      <rect x="8" y="58" width="9" height="28" rx="2" fill={SUP} {...TRAZO} strokeWidth="2.5" />
      <path d="M52 62V82" stroke={INK} strokeWidth="2.5" opacity="0.5" />
      <path d="M108 8V16M98 8H118" {...TRAZO} strokeWidth="3" />
      <circle cx="108" cy="8" r="4" fill={ACC} stroke={INK} strokeWidth="2" />
      <path d="M72 90C66 100 66 108 72 111C78 108 78 100 72 90Z" fill={ACC} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M96 94C92 100 92 105 96 107C100 105 100 100 96 94Z" fill={ACC} opacity="0.7" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </Lienzo>
  );
}

function OtroTecnico({ titulo }: { titulo?: string }) {
  return (
    <Lienzo titulo={titulo}>
      <path d="M32 52H130V102H46L32 88Z" fill={SUP} {...TRAZO} />
      <path d="M32 68H130" {...TRAZO} strokeWidth="2.5" />
      <path d="M62 52V40H100V52" {...TRAZO} />
      <rect x="73" y="60" width="14" height="16" rx="2" fill={ACC} {...TRAZO} strokeWidth="2.5" />
      <path d="M112 52L136 22" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      <path d="M112 52L136 22" stroke={TINT} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="138" cy="19" r="9" fill={TINT} {...TRAZO} strokeWidth="2.5" />
      <circle cx="138" cy="19" r="3.5" fill={SUP} stroke={INK} strokeWidth="2" />
    </Lienzo>
  );
}

/* ───────── Estados vacíos y especiales ───────── */

function Cotizaciones({ titulo }: { titulo?: string }) {
  return (
    <Lienzo titulo={titulo}>
      <path d="M46 12H98L116 30V104H46Z" fill={SUP} {...TRAZO} />
      <path d="M98 12V30H116" fill={TINT} {...TRAZO} strokeWidth="2.5" />
      <path d="M58 46H104M58 58H104M58 70H88" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity="0.55" />
      <rect x="58" y="82" width="46" height="14" fill={ACC} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <Rayo x={104} y={64} s={1.1} />
    </Lienzo>
  );
}

function Clientes({ titulo }: { titulo?: string }) {
  return (
    <Lienzo titulo={titulo}>
      <path d="M40 106C40 80 58 68 80 68C102 68 120 80 120 106Z" fill={TINT} {...TRAZO} />
      <circle cx="80" cy="44" r="17" fill={SUP} {...TRAZO} />
      <path d="M60 42a20 20 0 0 1 40 0Z" fill={ACC} {...TRAZO} />
      <path d="M56 42H104" {...TRAZO} strokeWidth="3.5" />
      <path d="M72 78V94M88 78V94" stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
    </Lienzo>
  );
}

function Precios({ titulo }: { titulo?: string }) {
  return (
    <Lienzo titulo={titulo}>
      <path d="M40 22H92L128 58L92 98H40Z" fill={SUP} {...TRAZO} />
      <circle cx="56" cy="40" r="6" fill={TINT} {...TRAZO} strokeWidth="2.5" />
      <text x="84" y="72" textAnchor="middle" fontSize="44" fontWeight="800" fill={ACC} stroke={INK} strokeWidth="1.6" paintOrder="stroke" style={{ fontFamily: 'var(--font-display)' }}>$</text>
    </Lienzo>
  );
}

function Busqueda({ titulo }: { titulo?: string }) {
  return (
    <Lienzo titulo={titulo}>
      <circle cx="70" cy="54" r="30" fill={TINT} {...TRAZO} />
      <path d="M92 76L120 104" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M92 76L120 104" stroke={ACC} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M56 54H84" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity="0.45" />
    </Lienzo>
  );
}

function Desconectado({ titulo }: { titulo?: string }) {
  return (
    <Lienzo titulo={titulo}>
      <path d="M8 72C20 72 22 60 34 60" {...TRAZO} />
      <path d="M34 48H60V72H34Z" fill={TINT} {...TRAZO} />
      <path d="M60 54H72M60 66H72" {...TRAZO} strokeWidth="4" />
      <path d="M104 48H132V72H104Z" fill={SUP} {...TRAZO} />
      <path d="M112 56H118M112 64H118" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M132 60H152" {...TRAZO} />
      <Rayo x={80} y={40} s={1} />
    </Lienzo>
  );
}

const MAPA = { electricista: Electricista, plomero: Plomero, otro: OtroTecnico, cotizaciones: Cotizaciones, clientes: Clientes, precios: Precios, busqueda: Busqueda, desconectado: Desconectado } as const;
export type TipoIlustracion = keyof typeof MAPA;

/** Ilustración por tipo. Decorativa por defecto; pasa `titulo` si comunica algo por sí sola. */
export function Ilustracion({ tipo, titulo, className = 'w-full' }: { tipo: TipoIlustracion; titulo?: string; className?: string }) {
  const C = MAPA[tipo];
  return (
    <div className={className} style={{ aspectRatio: '160 / 120' }}>
      <C titulo={titulo} />
    </div>
  );
}

/** Ilustración del oficio elegido (por nombre, tal como se guarda en la sesión). */
export function tipoDeOficio(oficio: string | null | undefined): TipoIlustracion {
  const o = (oficio ?? '').toLowerCase();
  if (o.startsWith('electric')) return 'electricista';
  if (o.startsWith('plomer') || o.startsWith('fontaner')) return 'plomero';
  return 'otro';
}
