'use client';

// KIT DE LANDING — §1 HERO (blueprint: 55 §1)
// Reglas embebidas: H1 bold completo con acento vía copy marcado · subtítulo con
// tope duro de 14 palabras (warn + truncado) · CTA vivo ≥52px con sombra tintada ·
// franja de prueba social como slot (SOLO datos reales — 19 §1) · mesh sutil de
// fondo YA incluido · carga inmediata (fade simple, nada que compita con el LCP).

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Camera } from 'lucide-react';
import { CtaButton } from './ui';
import { Logo } from '@/components/app/Marca';
import { MarkedCopy, truncarMarcado, warnCopy } from './MarkedCopy';

export interface HeroProps {
  appName: string;
  /** Logo real del proyecto; sin él, marca mínima con el acento. */
  logo?: ReactNode;
  loginHref?: string;
  loginLabel?: string;
  /** Para quién es, encima del H1 (p. ej. "Para electricistas, plomeros…"): quien llega de un anuncio se reconoce al instante. */
  paraQuien?: string;
  /** Copy marcado — máx 8-10 palabras, 1-3 en [acento]. */
  h1Marked: string;
  /** Copy MARCADO — máx 14 palabras (52): el kit trunca y avisa si excede. */
  subtitleMarked: string;
  /** 1ª persona + beneficio ("Probar mi primer escaneo") — nunca "Registrarse". */
  ctaLabel: string;
  /** id estable del CTA (medición y píxel). */
  ctaId?: string;
  /** Destino: checkout de Hotmart u /onboarding. */
  ctaHref: string;
  /** Franja bajo el CTA (posición FIJA de 19 §1). Día 1 sin números: la garantía. */
  socialProof?: ReactNode;
  /** Screenshot real o mini-demo honesto. Sin visual → placeholder honesto. */
  visual?: ReactNode;
  /** true: el visual ya trae su propio marco (p. ej. un teléfono) y no se envuelve en la tarjeta. */
  visualConMarcoPropio?: boolean;
  /** Sugerencia CONCRETA de qué imagen poner en el placeholder — nunca "imagen aquí". */
  visualPlaceholderSugerencia?: string;
  id?: string;
}

export function Hero({
  appName,
  logo,
  loginHref,
  loginLabel = 'Entrar',
  paraQuien,
  h1Marked,
  subtitleMarked,
  ctaLabel,
  ctaId,
  ctaHref,
  socialProof,
  visual,
  visualConMarcoPropio = false,
  visualPlaceholderSugerencia = 'captura de la pantalla principal con datos reales',
  id = 'hero',
}: HeroProps) {
  const reduce = useReducedMotion();
  warnCopy('Hero → h1', h1Marked, 10);
  warnCopy('Hero → subtítulo', subtitleMarked, 14);
  const subtitulo = truncarMarcado(subtitleMarked, 14);

  return (
    <section id={id} className="plano relative overflow-hidden">
      {/* Fondo con profundidad: mesh/radial sutil del acento — nunca fill plano */}
      <div
        aria-hidden="true"
        className="cy-glow pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(900px 480px at 50% -10%, color-mix(in oklab, var(--accent) 8%, transparent) 0%, transparent 60%), ' +
            'radial-gradient(640px 420px at 100% 0%, color-mix(in oklab, var(--accent-2) 6%, transparent) 0%, transparent 55%)',
        }}
      />

      <div className="mx-auto w-full max-w-[1140px] px-5">
        {/* Header 64px: marca a la izquierda, SOLO "Entrar" terciario a la derecha (19) */}
        <header className="flex h-16 items-center justify-between">
          <a href="/" className="flex min-h-11 items-center gap-2 text-[16px] font-semibold text-[var(--text-primary)]">
            {logo ?? <Logo tamano={22} icono claseIcono="max-[359px]:hidden" />}
            {logo ? appName : null}
          </a>
          <nav className="flex items-center gap-3 sm:gap-5">
            <a href="#oferta" className="flex min-h-11 min-w-11 items-center justify-center text-[16px] font-medium text-[var(--text-secondary)] sm:text-[16px]">
              Precios
            </a>
            <a href="#preguntas" className="flex min-h-11 min-w-11 items-center justify-center text-[16px] font-medium text-[var(--text-secondary)] sm:text-[16px]">
              Preguntas
            </a>
            {loginHref && (
              <a href={loginHref} className="flex min-h-11 min-w-11 items-center justify-center text-[16px] font-medium text-[var(--text-tertiary)] sm:text-[16px]">
                {loginLabel}
              </a>
            )}
          </nav>
        </header>

        {/* Carga inmediata: fade simple 300ms — el LCP manda.
            Móvil: una columna centrada. Desde 768 px: texto y CTA a la izquierda y la maqueta a la derecha. */}
        <motion.div
          initial={false}
          animate={{ opacity: 1 }}
          transition={{ duration: reduce ? 0 : 0.3 }}
          className="mx-auto grid w-full max-w-[1140px] grid-cols-1 items-center pt-10 text-center md:grid-cols-[minmax(0,1fr)_300px] md:gap-x-10 md:pt-16 md:text-left lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-16"
        >
          <div className="flex flex-col items-center md:items-start">
            {paraQuien && (
              <p className="mb-3 text-balance text-[16px] font-semibold leading-snug text-[var(--accent-text)]">{paraQuien}</p>
            )}
            {/* H1: bold completo por defecto; el acento lo pone el [acento] del copy. Fluido: 36 px a 320 px, 48 px desde 1024 px. */}
            <h1 className="text-balance text-[clamp(2.25rem,1.6rem+2.6vw,3rem)] font-bold leading-[1.08] tracking-[-0.01em] text-[var(--text-primary)] [font-family:var(--font-display)]">
              <MarkedCopy text={h1Marked} />
            </h1>

            <p className="mt-4 max-w-[560px] text-[18px] leading-relaxed text-[var(--text-secondary)]">
              <MarkedCopy text={subtitulo} />
            </p>

            <div className="mt-6 w-full sm:w-auto">
              <CtaButton href={ctaHref} id={ctaId}>{ctaLabel}</CtaButton>
            </div>

            {/* Franja de prueba social: 8-12px bajo el CTA — SOLO números reales */}
            {socialProof && (
              <div className="mt-3 text-[16px] text-[var(--text-secondary)]">{socialProof}</div>
            )}
          </div>

          {/* Visual del producto: asoma en el primer viewport e invita al scroll */}
          <div className="mt-10 w-full max-w-[720px] md:mt-0 md:mx-auto md:max-w-none">
            {visual && visualConMarcoPropio ? (
              <div className="relative mx-auto w-fit">
                <div
                  aria-hidden="true"
                  className="cy-glow pointer-events-none absolute -inset-x-16 -inset-y-10 -z-10"
                  style={{ background: 'radial-gradient(closest-side, color-mix(in oklab, var(--accent) 26%, transparent), transparent)' }}
                />
                {visual}
              </div>
            ) : visual ? (
              <div className="overflow-hidden rounded-[var(--radius-card)] border border-[color-mix(in_oklab,var(--accent)_18%,transparent)] shadow-[var(--shadow-2)]">
                {visual}
              </div>
            ) : (
              /* Placeholder HONESTO: dashed + ratio fijo (CLS 0) + sugerencia.
                 Pendiente de montar el visual real. */
              <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border-2 border-dashed border-[color-mix(in_oklab,var(--text-tertiary)_45%,transparent)] bg-[color-mix(in_oklab,var(--accent)_5%,transparent)] px-8">
                <Camera size={20} color="var(--text-secondary)" aria-hidden="true" />
                <p className="max-w-[36ch] text-center text-[16px] font-medium leading-snug text-[var(--text-secondary)]">
                  Sugerencia: {visualPlaceholderSugerencia}
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
