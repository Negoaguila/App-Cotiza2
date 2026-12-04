'use client';

// Piezas compartidas de la app interna: carga (skeleton), vacío, error y
// deshacer. Un solo lugar para que todas las pantallas se comporten igual.

import { useEffect, useRef, useState } from 'react';
import { parsearMonto } from '@/lib/plantilla';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, RotateCcw } from 'lucide-react';
import { RESORTE } from '@/lib/movimiento';
import { Ilustracion, type TipoIlustracion } from '@/components/app/Ilustraciones';

export function Skeleton({ filas = 3, alto = 72 }: { filas?: number; alto?: number }) {
  return (
    <div role="status" aria-label="Cargando" className="flex flex-col gap-3">
      {Array.from({ length: filas }, (_, i) => (
        <div
          key={i}
          className="cy-anim rounded-[var(--radius-card)] bg-[var(--surface)]"
          style={{
            height: alto,
            backgroundImage: 'linear-gradient(90deg, transparent, color-mix(in oklab, var(--text-primary) 6%, transparent), transparent)',
            backgroundSize: '200px 100%',
            backgroundRepeat: 'no-repeat',
            animation: 'cy-brillo 1.4s ease-out infinite',
          }}
        />
      ))}
    </div>
  );
}

export function Vacio({ titulo, texto, accion, ilustracion }: { titulo: string; texto: string; accion?: React.ReactNode; ilustracion?: TipoIlustracion }) {
  return (
    <div className="mt-6 flex flex-col items-center px-2 text-center">
      {ilustracion && <Ilustracion tipo={ilustracion} className="mb-2 w-[176px]" />}
      <p className="text-[18px] font-bold uppercase [font-family:var(--font-display)]">{titulo}</p>
      <p className="mt-2 max-w-[34ch] text-[16px] leading-snug text-[var(--text-secondary)]">{texto}</p>
      {accion && <div className="mt-4 w-full max-w-[320px]">{accion}</div>}
    </div>
  );
}

export function MensajeError({ texto, onReintentar }: { texto: string; onReintentar?: () => void }) {
  return (
    <div role="alert" className="mt-8 bg-[var(--surface)] p-4 text-center" style={{ borderLeft: '3px solid var(--color-error)' }}>
      <p className="text-[16px] leading-snug">{texto}</p>
      {onReintentar && (
        <button type="button" onClick={onReintentar} className="mt-3 h-11 px-4 text-[16px] font-semibold text-[var(--accent-text)] [touch-action:manipulation]">
          Intentar de nuevo
        </button>
      )}
    </div>
  );
}

/** Aviso con "Deshacer" sobre la barra inferior. Dura 10 s. */
export function AvisoDeshacer({ texto, onDeshacer, onCerrar }: { texto: string; onDeshacer: () => void; onCerrar: () => void }) {
  // El temporizador solo se reinicia con un aviso nuevo (no en cada render).
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  });
  useEffect(() => {
    const t = window.setTimeout(() => cerrar.current(), 10000);
    return () => window.clearTimeout(t);
  }, [texto]);
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={RESORTE.entrada}
      className="elev-4 fixed inset-x-4 bottom-[88px] z-30 mx-auto flex max-w-[400px] items-center justify-between gap-3 bg-[var(--surface)] py-1 pl-4 pr-1"
      style={{ borderLeft: '3px solid var(--accent)' }}
    >
      <p className="text-[16px]">{texto}</p>
      <button type="button" onClick={onDeshacer} className="flex h-11 shrink-0 items-center gap-1.5 px-3 text-[16px] font-semibold text-[var(--accent-text)] [touch-action:manipulation]">
        <RotateCcw size={15} aria-hidden="true" /> Deshacer
      </button>
    </motion.div>
  );
}

/** Entrada suave y escalonada de bloques y filas (respeta movimiento reducido).
 * El primer bloque (i = 0) aparece de inmediato: si arranca con opacidad 0, retrasa el LCP de la pantalla. */
function useEntrada(i: number) {
  const reduce = useReducedMotion();
  return {
    initial: reduce || i === 0 ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { ...RESORTE.entrada, delay: Math.min(i, 6) * 0.06 },
  };
}

export function Entrada({ i = 0, className, style, children }: { i?: number; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return (
    <motion.div className={className} style={style} {...useEntrada(i)}>
      {children}
    </motion.div>
  );
}

export function EntradaItem({ i = 0, className, style, children }: { i?: number; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return (
    <motion.li className={className} style={style} {...useEntrada(i)}>
      {children}
    </motion.li>
  );
}

/** Campo de dinero: acepta "45.000", "45,000" o "$ 45 000" y entrega un número. No usa type="number"
 * porque el navegador lee "45.000" como 45. */
export function CampoMonto({
  valor,
  onCambio,
  moneda,
  className,
  ...resto
}: {
  valor: number;
  onCambio: (n: number) => void;
  moneda: string;
  className?: string;
  'aria-label'?: string;
  placeholder?: string;
}) {
  const [texto, setTexto] = useState(String(valor));
  // Si el valor cambia desde fuera (otra línea, reiniciar), el texto se sincroniza.
  useEffect(() => {
    if (parsearMonto(texto, moneda) !== valor) setTexto(String(valor));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor]);
  return (
    <input
      {...resto}
      type="text"
      inputMode="decimal"
      className={className}
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value);
        const n = parsearMonto(e.target.value, moneda);
        if (n !== null) onCambio(n);
      }}
    />
  );
}

/** Celebración sobria de un hito real (hoy: marcar una cotización como cobrada). Un sello cae con
 * cuerpo y salen chispas de la marca. Dura ~1,8 s, no bloquea toques y se anuncia a lectores de pantalla.
 * Con movimiento reducido: solo el sello, sin caída ni chispas. */
export function Celebracion({ visible, titulo, detalle, onFin }: { visible: boolean; titulo: string; detalle?: string; onFin: () => void }) {
  const reduce = useReducedMotion();
  const fin = useRef(onFin);
  useEffect(() => {
    fin.current = onFin;
  });
  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => fin.current(), reduce ? 1400 : 1900);
    return () => window.clearTimeout(t);
  }, [visible, reduce]);
  const chispas = Array.from({ length: 14 }, (_, i) => {
    const ang = (i / 14) * Math.PI * 2 + (i % 2 ? 0.2 : 0);
    const dist = 110 + (i % 3) * 34;
    return { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, giro: (i % 2 ? 1 : -1) * (60 + i * 11), t: 0.1 + (i % 4) * 0.04 };
  });
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center print:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.35 } }}
        >
          <div className="absolute inset-0 bg-[color-mix(in_oklab,var(--bg)_58%,transparent)]" />
          {!reduce &&
            chispas.map((c, i) => (
              <motion.svg
                key={i}
                width="18"
                height="26"
                viewBox="0 0 64 64"
                aria-hidden="true"
                className="absolute"
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.3, rotate: 0 }}
                animate={{ x: c.x, y: c.y, opacity: [0, 1, 1, 0], scale: [0.3, 1.1, 0.8], rotate: c.giro }}
                transition={{ duration: 1.1, delay: c.t, ease: [0.16, 1, 0.3, 1] }}
              >
                <path d="M36 4 14 38h15l-5 22 26-36H34z" fill="var(--accent)" />
              </motion.svg>
            ))}
          <motion.div
            initial={reduce ? false : { scale: 2.2, rotate: -14, opacity: 0 }}
            animate={{ scale: 1, rotate: reduce ? 0 : -6, opacity: 1 }}
            transition={RESORTE.celebracion}
            className="relative flex flex-col items-center gap-1 border-[3px] border-[var(--success)] bg-[var(--surface)] px-8 py-4 text-[var(--success)] elev-5"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 18px 100%, 0 calc(100% - 18px))' }}
          >
            <span className="flex items-center gap-2 text-[36px] font-extrabold uppercase leading-none tracking-[0.02em] [font-family:var(--font-display)]">
              <Check size={32} strokeWidth={3.5} aria-hidden="true" />
              {titulo}
            </span>
            {detalle && <span className="cifra text-[18px] font-bold [font-family:var(--font-display)]">{detalle}</span>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const TRATOS = new Set(['don', 'dona', 'doña', 'sr', 'sra', 'senor', 'señor', 'senora', 'señora', 'ing', 'arq', 'dr', 'dra', 'la', 'el']);
const TONOS_AVATAR = [
  { fondo: 'var(--text-primary)', texto: 'var(--bg)' },
  { fondo: 'color-mix(in oklab, var(--text-primary) 22%, var(--surface))', texto: 'var(--text-primary)' },
  { fondo: 'color-mix(in oklab, var(--text-primary) 12%, var(--surface))', texto: 'var(--text-primary)' },
  { fondo: 'color-mix(in oklab, var(--text-primary) 34%, var(--surface))', texto: 'var(--text-primary)' },
] as const;

/** Iniciales de un nombre ("Doña Rosa Pérez" → "RP"); sin tratos ni artículos. */
export function iniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  const utiles = palabras.filter((w) => !TRATOS.has(w.toLowerCase().replace(/\./g, '')));
  const base = utiles.length ? utiles : palabras;
  return (base.slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();
}

/** Avatar con iniciales: el tono sale del nombre, así cada cliente conserva siempre el mismo. */
export function Avatar({ nombre, size = 44 }: { nombre: string; size?: number }) {
  let h = 0;
  for (const ch of nombre.trim().toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const tono = TONOS_AVATAR[h % TONOS_AVATAR.length];
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center font-bold uppercase [font-family:var(--font-display)]"
      style={{
        width: size,
        height: size,
        background: tono.fondo,
        color: tono.texto,
        fontSize: Math.round(size * 0.42),
        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 8px 100%, 0 calc(100% - 8px))',
      }}
    >
      {iniciales(nombre)}
    </span>
  );
}
