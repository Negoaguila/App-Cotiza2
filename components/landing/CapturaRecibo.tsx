'use client';

// FIRMA DE COTIZAYA para el héroe de la landing: la pantalla «Hoy» real (con datos de ejemplo)
// dentro de un teléfono cortado a la mitad, sobre un recibo de papel dentado, con el total en
// cifra grande y la tarjeta «Enviada» con check. Todo lo que aparece sale de esa pantalla.
// La parte de abajo de la captura se funde con el fondo; el teléfono flota despacio.

import Image from 'next/image';
import { motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';

export interface CapturaReciboProps {
  /** Captura real de la pantalla principal: mitad superior, 2×, 780 px de ancho. */
  src: string;
  /** Alt descriptivo: «Pantalla principal de la app <nombre>». */
  alt: string;
  /** Etiqueta del total, tal como la pantalla la escribe. */
  etiquetaTotal: string;
  /** Cifra del total, ya formateada igual que en la app. */
  total: string;
  /** Estado de la tarjeta flotante: el texto que la app muestra en esa pantalla. */
  estado: string;
  /** Detalle de la tarjeta: número y cliente que la app muestra en esa pantalla. */
  detalle: string;
}

// Dimensiones de la captura (WebP de la mitad superior de la pantalla a 2×): 390 × 2 px de ancho.
const CAPTURA_ANCHO = 780;
const CAPTURA_ALTO = 979;

// Máscara de la captura: sólida hasta el 62 % y transparente en la base.
const MASCARA = 'linear-gradient(to bottom, #000 62%, transparent)';

// Borde dentado del recibo: dientes de 9 px cada 1/16 del ancho, arriba y abajo.
const DIENTES = 16;
const ALTO_DIENTE = 9;
function poligonoDentado(): string {
  const arriba: string[] = [];
  const abajo: string[] = [];
  for (let i = 0; i <= DIENTES; i++) {
    const x = `${((i / DIENTES) * 100).toFixed(2)}%`;
    arriba.push(`${x} ${i % 2 === 0 ? 0 : ALTO_DIENTE}px`);
  }
  for (let i = DIENTES; i >= 0; i--) {
    const x = `${((i / DIENTES) * 100).toFixed(2)}%`;
    abajo.push(`${x} ${i % 2 === 0 ? '100%' : `calc(100% - ${ALTO_DIENTE}px)`}`);
  }
  return `polygon(${[...arriba, ...abajo].join(', ')})`;
}
const RECIBO = { clipPath: poligonoDentado() } as const;

// Esquina cortada de las tarjetas de la app (misma forma que Hoy).
const CORTE = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 18px 100%, 0 calc(100% - 18px))' } as const;

export function CapturaRecibo({ src, alt, etiquetaTotal, total, estado, detalle }: CapturaReciboProps) {
  const reduce = useReducedMotion();

  return (
    <div className="relative mx-auto w-[272px] sm:w-[300px] lg:w-[340px]">
      {/* Recibo de papel dentado detrás del teléfono. Decorativo. */}
      <div aria-hidden="true" className="sombra-corte pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[var(--surface)]" style={RECIBO} />
      </div>

      {/* Teléfono cortado: flota despacio (7 s, 8 px); con movimiento reducido queda quieto. */}
      <motion.div
        animate={reduce ? undefined : { y: [0, -8, 0] }}
        transition={reduce ? undefined : { duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="relative mx-auto w-[80%]"
      >
        <div
          className="relative overflow-hidden rounded-[28px] border-[5px]"
          style={{
            borderColor: 'color-mix(in oklab, var(--text-primary) 90%, var(--accent))',
            WebkitMaskImage: MASCARA,
            maskImage: MASCARA,
          }}
        >
          <Image
            src={src}
            alt={alt}
            width={CAPTURA_ANCHO}
            height={CAPTURA_ALTO}
            fetchPriority="high"
            sizes="(min-width: 1024px) 272px, (min-width: 640px) 240px, 218px"
            className="block h-auto w-full"
          />
        </div>
        {/* Velo del fondo de la sección en la base: el teléfono se funde sin corte brusco. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] rounded-b-[24px]"
          style={{ background: 'linear-gradient(to top, var(--bg) 0%, transparent 100%)' }}
        />

        {/* Tarjeta «Enviada» con check: flota sobre el borde derecho del teléfono. Decorativa. */}
        <div aria-hidden="true" className="sombra-corte absolute -right-7 top-[80%] max-w-[calc(100%+28px)]">
          <div className="flex items-center gap-3 bg-[var(--surface)] py-3 pl-3 pr-4" style={CORTE}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--chip-bg)] text-[var(--accent-text)]">
              <Check size={18} strokeWidth={3} />
            </span>
            <span className="min-w-0">
              <span className="block text-[16px] font-bold leading-tight text-[var(--text-primary)]">{estado}</span>
              <span className="block text-[16px] leading-snug text-[var(--text-secondary)]">{detalle}</span>
            </span>
          </div>
        </div>
      </motion.div>

      {/* Total en cifra grande, impreso en el recibo bajo el teléfono. Decorativo: la captura ya lo dice. */}
      <div aria-hidden="true" className="relative mt-5 px-6 pb-7 text-center">
        <div
          className="mx-auto mb-3 w-[78%] border-t-2 border-dashed"
          style={{ borderColor: 'color-mix(in oklab, var(--text-primary) 22%, transparent)' }}
        />
        <p className="text-[16px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">{etiquetaTotal}</p>
        <p className="mt-1 whitespace-nowrap text-[52px] font-extrabold leading-none tabular-nums text-[var(--accent-text)] [font-family:var(--font-display)] sm:text-[56px]">
          {total}
        </p>
      </div>
    </div>
  );
}
