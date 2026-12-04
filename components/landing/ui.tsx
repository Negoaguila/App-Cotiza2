'use client';

// KIT DE LANDING — ui.tsx
// Piezas compartidas de las 10 secciones. La estructura premium vive AQUÍ
// (chips 44px, hairline degradada, checkmarks custom, sticky CTA con safe-area,
// alternancia base/elevado, reveal con reduced-motion): las secciones componen,
// no re-estilan. Consume SOLO los tokens de tokens.css.

import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { Check } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/* ── <Accent> — la palabra que vende, en el acento del kit ─────────────────── */
export function Accent({ children }: { children: ReactNode }) {
  return <span className="texto-acento">{children}</span>;
}

/* ── <Kicker> — caps 12px/600 tracking +0.08em en acento (máx 1 por sección) ── */
export function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-text)]">
      <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-[var(--accent)] to-transparent" />
      {children}
    </p>
  );
}

/* ── <IconChip> — ícono SVG 22px dentro de chip 44px (55: jamás emoji) ──────
   tone 'accent' para secciones cálidas · 'muted' para íconos de dolor (§2:
   neutro apagado, nunca checks verdes). La FORMA la decide --radius-button:
   una sola forma de chip por página. */
export function IconChip({ icon: Icono, tone = 'accent' }: { icon: LucideIcon; tone?: 'accent' | 'muted' }) {
  const acento = tone === 'accent';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-button)] border ${
        acento
          ? 'border-[color-mix(in_oklab,var(--accent)_22%,transparent)] bg-[var(--chip-bg)]'
          : 'border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[color-mix(in_oklab,var(--text-tertiary)_12%,transparent)]'
      }`}
    >
      <Icono size={22} strokeWidth={2} color={acento ? 'var(--accent)' : 'var(--text-secondary)'} aria-hidden="true" />
    </span>
  );
}

/* ── <Hairline> — borde degradado 1-2px, técnica padding-box/border-box.
   Señal de "esto importa": máx 1-3 usos por página (plan recomendado, garantía,
   chip del mecanismo). emphasis = EL elemento de la vista (2px, acento 55%). ── */
export function Hairline({
  emphasis = false,
  surface = 'surface',
  className = '',
  children,
}: {
  emphasis?: boolean;
  surface?: 'surface' | 'surface-2' | 'bg';
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`rounded-[var(--radius-card)] ${className}`}
      style={{
        border: `${emphasis ? 2 : 1}px solid transparent`,
        background:
          `linear-gradient(var(--${surface}), var(--${surface})) padding-box, ` +
          `linear-gradient(135deg, color-mix(in oklab, var(--accent) ${emphasis ? 55 : 40}%, transparent), transparent 60%) border-box`,
      }}
    >
      {children}
    </div>
  );
}

/* ── <CheckCustom> — círculo acento 12% + check SVG.
   Nunca el ✓ del sistema ni emoji. ── */
export function CheckCustom() {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 inline-flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--accent)_12%,transparent)]"
    >
      <Check size={13} strokeWidth={2.5} color="var(--accent)" aria-hidden="true" />
    </span>
  );
}

/* ── <SectionShell> — ritmo vertical y alternancia base↔elevado.
   64px mobile / 96px desktop; compacta (garantía) 48/64. flush pega las
   secciones que son UN movimiento visual (problema+agitación). ── */
export function SectionShell({
  id,
  elevacion = 'base',
  compacta = false,
  flush = 'none',
  brillo = 'none',
  ariaLabel,
  className = '',
  children,
}: {
  id?: string;
  elevacion?: 'base' | 'elevada';
  compacta?: boolean;
  flush?: 'none' | 'top' | 'bottom';
  /** Resplandor tonal del acento en una esquina — da profundidad sin fill plano. */
  brillo?: 'none' | 'izquierda' | 'derecha' | 'centro';
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  const pt = flush === 'top' ? 'pt-0' : compacta ? 'pt-12 md:pt-16' : 'pt-16 md:pt-24';
  const pb = flush === 'bottom' ? 'pb-8 md:pb-10' : compacta ? 'pb-12 md:pb-16' : 'pb-16 md:pb-24';
  return (
    <section
      id={id}
      aria-label={ariaLabel}
      className={`relative isolate overflow-hidden ${pt} ${pb} ${className}`}
      style={
        elevacion === 'elevada'
          ? { background: 'linear-gradient(180deg, var(--surface) 0%, color-mix(in oklab, var(--surface) 70%, var(--bg)) 100%)' }
          : undefined
      }
    >
      {flush !== 'top' && <div aria-hidden="true" className="divisor-seccion absolute inset-x-0 top-0" />}
      {brillo !== 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -z-10 size-[520px] rounded-full"
          style={{
            top: '-120px',
            [brillo === 'derecha' ? 'right' : 'left']: brillo === 'centro' ? 'calc(50% - 260px)' : '-200px',
            background: 'radial-gradient(closest-side, color-mix(in oklab, var(--accent) 13%, transparent), transparent)',
          }}
        />
      )}
      <div className="mx-auto w-full max-w-[1140px] px-5">{children}</div>
    </section>
  );
}

/* ── useReveal — variants de entrada whileInView con stagger, UNA sola vez,
   reduced-motion respetado (movimiento fuera, fade dentro — 55 T4).
   OJO SSR: el valor `y` del estado "hidden" se mantiene CONSTANTE (20px) sin
   importar `reduce` — es lo que se pinta en el primer render, servidor y
   cliente por igual. `useReducedMotion()` devuelve null en el servidor y el
   valor real recién en el cliente; si `y` dependiera de `reduce` ahí, server
   y cliente pintarían transforms distintos → hydration mismatch (visto en
   dev con "prefers-reduced-motion" activo). `reduce` solo ajusta el TRANSITION
   (duración/stagger), que no se aplica como estilo inline en el primer paint. */
export function useReveal(stagger = 0.07): { contenedor: Variants; item: Variants } {
  const reduce = useReducedMotion();
  return {
    contenedor: {
      hidden: {},
      visible: { transition: { staggerChildren: reduce ? 0 : stagger } },
    },
    item: {
      hidden: { opacity: 0, y: 20 },
      // Con movimiento reducido el reveal termina en su estado final de inmediato (duración 0).
      visible: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] } },
    },
  };
}

/* Props estándar para el contenedor con reveal — evita repetir en cada sección. */
export const VIEWPORT_ONCE = { once: true, amount: 0.2 } as const;

/* ── <CtaButton> — el CTA vivo del kit: ≥52px, whileTap 0.97, sombra tintada.
   El texto sobre acento usa --bg: si tu guía de marca rompe el contraste AA ahí,
   ajusta los tokens, no el componente. ── */
export function CtaButton({
  href,
  children,
  alto = 52,
  fullMobile = true,
  variant = 'solid',
  id,
  evento = 'inicio-compra',
}: {
  href: string;
  children: ReactNode;
  alto?: 52 | 56;
  fullMobile?: boolean;
  /** 'solid' = CTA vivo (acción principal) · 'outline' = menos peso visual
   * (planes no-recomendados, acciones secundarias) — mismo componente,
   * nunca reimplementado a mano fuera de aquí. */
  variant?: 'solid' | 'outline';
  /** id estable del CTA (para medir y para el píxel de Meta). */
  id?: string;
  /** Nombre del evento que se mide con el clic (data-evento). Por defecto, inicio de compra. */
  evento?: string;
}) {
  const skin =
    variant === 'outline'
      ? 'border border-[color-mix(in_oklab,var(--accent)_45%,transparent)] text-[var(--accent-text)] transition-colors duration-150 hover:bg-[var(--chip-bg)]'
      : 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_8px_30px_color-mix(in_oklab,var(--accent)_25%,transparent)] transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--accent)_88%,var(--text-primary))]';
  return (
    <motion.a
      whileTap={variant === 'solid' ? undefined : { scale: 0.97 }}
      href={href}
      id={id}
      data-cta
      data-evento={evento}
      className={`inline-flex items-center justify-center rounded-[var(--radius-button)] px-4 text-center text-[18px] font-semibold [touch-action:manipulation] sm:px-8 ${skin} ${
        variant === 'solid' ? 'h-16' : alto === 56 ? 'h-14' : 'h-[52px]'
      } ${fullMobile ? 'w-full sm:w-auto' : ''}`}
    >
      {children}
    </motion.a>
  );
}

/* ── <StickyCtaMobile> — barra fija inferior SOLO mobile.
   Aparece cuando el hero sale del viewport; se oculta frente a la oferta y al
   CTA final; safe-area respetada. DOS estados (T2): antes de ver la oferta el
   botón hace scroll a #oferta ("ver precios"); después de verla, cambia al CTA
   comercial — nunca saltar una oferta que la persona todavía no vio. */
export function StickyCtaMobile({
  labelComercial,
  href,
  heroId = 'hero',
  ofertaId = 'oferta',
  ctaFinalId = 'cta-final',
  id = 'cta-sticky',
  evento = 'inicio-compra',
}: {
  labelComercial: string;
  href: string;
  heroId?: string;
  ofertaId?: string;
  ctaFinalId?: string;
  id?: string;
  evento?: string;
}) {
  const reduce = useReducedMotion();
  // Un solo CTA primario a la vez: la barra usa el MISMO texto y destino que el
  // CTA del hero y se esconde mientras haya otro CTA, el hero, la oferta o el
  // cierre a la vista (nunca dos botones primarios apilados).
  const [ocultoPor, setOcultoPor] = useState<Set<string>>(new Set());

  useEffect(() => {
    const visibles = new Set<string>();
    const objetivos: Array<[string, Element]> = [];
    for (const id of [heroId, ofertaId, ctaFinalId]) {
      const el = document.getElementById(id);
      if (el) objetivos.push([id, el]);
    }
    document.querySelectorAll('[data-cta]').forEach((el, i) => objetivos.push([`cta-${i}`, el]));
    const claves = new Map<Element, string>(objetivos.map(([k, el]) => [el, k]));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const k = claves.get(e.target);
          if (!k) continue;
          if (e.isIntersecting) visibles.add(k);
          else visibles.delete(k);
        }
        setOcultoPor(new Set(visibles));
      },
      { threshold: 0.1 }
    );
    objetivos.forEach(([, el]) => io.observe(el));
    return () => io.disconnect();
  }, [heroId, ofertaId, ctaFinalId]);

  const visible = ocultoPor.size === 0;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: reduce ? 0 : 88, opacity: 1 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: reduce ? 0 : 88, opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[color-mix(in_oklab,var(--text-tertiary)_25%,transparent)] bg-[var(--surface)] px-4 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-12px_24px_-14px_var(--canto-fila)] md:hidden"
        >
          <motion.a
            href={href}
            id={id}
            data-evento={evento}
            className="flex h-16 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-center text-[18px] font-semibold text-[var(--on-accent)] px-4 [touch-action:manipulation]"
          >
            {labelComercial}
          </motion.a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
