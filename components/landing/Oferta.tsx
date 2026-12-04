'use client';

// KIT DE LANDING — §6 OFERTA
// Reglas embebidas: el ANUAL va PRIMERO en el DOM (recomendado, mobile arriba) ·
// badge de trial en AMBAS cards SOLO si trialDias existe (sin
// esquema de trial NO se pinta — prohibido inventarlo) · total anual SIEMPRE
// visible ("Se cobra $X/año") · ahorro en MESES, no en % · hairline degradada en
// la card recomendada (el uso canónico de la técnica) · checkmarks custom.
// El destino de los CTAs sigue al modelo de monetización (checkout o /onboarding).

import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { CheckCustom, CtaButton, Hairline, Kicker, SectionShell, useReveal, VIEWPORT_ONCE } from './ui';
import { MarkedCopy, warnCopy, warnRango } from './MarkedCopy';

export interface PlanOferta {
  nombre: string;
  /** La cifra DOMINANTE (36px), ya formateada (p. ej. "US$12,99"). */
  precioMes: string;
  sufijo?: string;
  ctaLabel: string;
  ctaHref: string;
  /** id estable del CTA del plan (medición y píxel). */
  ctaId?: string;
  /** 4-6 features en lenguaje de RESULTADO, máx 12 palabras c/u. */
  features: string[];
}

export interface OfertaProps {
  kicker?: string;
  /** Copy MARCADO del título (máx 8 palabras). */
  tituloMarked: string;
  /** N días de trial. undefined = esquema SIN trial → sin badge. */
  trialDias?: number;
  /** El plan ANUAL — recomendado, primero en el DOM. */
  anual: PlanOferta & {
    /** "Se cobra $X/año" — OBLIGATORIO: el total nunca se esconde. */
    totalAnual: string;
    /** Ahorro en meses ("2 meses gratis") — el elemento más ruidoso tras el CTA. */
    ahorro: string;
    badge?: string;
  };
  mensual: PlanOferta;
  /** Stack de valor Hormozi opcional — total TACHADO del stack, jamás precio falso. */
  stack?: {
    lineas: { resultado: string; valor: string }[];
    totalTachado: string;
    nota?: string;
  };
  /** Línea corta de garantía bajo CADA CTA de plan (regla dura: la garantía se
   * nombra cerca del CTA de compra, no solo en su propia sección más abajo). */
  garantiaCorta?: string;
  /** Aviso visible bajo el título cuando los precios o la garantía son de muestra (p. ej. "Ejemplo: …"). */
  avisoEjemplo?: string;
  /** default 'oferta' — lo observa StickyCtaMobile. */
  id?: string;
}

function TrialBadge({ dias }: { dias: number }) {
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--accent)_13%,transparent)] px-2.5 py-1 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--accent-text)]">
      <Star size={12} strokeWidth={2.5} aria-hidden="true" />
      {dias} días gratis
    </span>
  );
}

function Precio({ plan }: { plan: PlanOferta }) {
  return (
    <div>
      <p className="flex items-baseline gap-1">
        <span className="text-[36px] font-bold leading-none tabular-nums text-[var(--text-primary)] [font-family:var(--font-display)]">
          {plan.precioMes}
        </span>
        <span className="whitespace-nowrap text-[16px] text-[var(--text-secondary)]">{plan.sufijo ?? '/mes'}</span>
      </p>
    </div>
  );
}

function Features({ items, origen }: { items: string[]; origen: string }) {
  warnRango(`${origen} → features`, items.length, 4, 6);
  items.forEach((f, i) => warnCopy(`${origen} → feature ${i + 1}`, f, 12));
  return (
    <ul className="mt-5 flex flex-col gap-3">
      {items.map((f, i) => (
        <li key={i} className="flex items-start gap-3 text-[16px] leading-snug text-[var(--text-primary)]">
          <CheckCustom />
          <span>{f}</span>
        </li>
      ))}
    </ul>
  );
}

export function Oferta({
  kicker,
  tituloMarked,
  trialDias,
  anual,
  mensual,
  stack,
  garantiaCorta,
  avisoEjemplo,
  id = 'oferta',
}: OfertaProps) {
  warnCopy('Oferta → título', tituloMarked, 8);
  const { contenedor, item } = useReveal();

  return (
    <SectionShell id={id} elevacion="base" brillo="derecha" ariaLabel="Planes y precios">
      <motion.div variants={contenedor} initial="hidden" whileInView="visible" viewport={VIEWPORT_ONCE}>
        <motion.div variants={item} className="mx-auto max-w-[620px] text-center">
          {kicker && <Kicker>{kicker}</Kicker>}
          <h2 className="text-balance text-[clamp(2.25rem,1.6rem+2.6vw,3rem)] font-bold leading-[1.1] text-[var(--text-primary)] [font-family:var(--font-display)]">
            <MarkedCopy text={tituloMarked} />
          </h2>
          {avisoEjemplo && <p className="mt-3 text-[16px] text-[var(--text-secondary)]">{avisoEjemplo}</p>}
        </motion.div>

        {/* Stack de valor Hormozi — ARRIBA de los planes; el tachado es del TOTAL
            del stack (nunca un precio mensual falso inflado — 50 C5) */}
        {stack && (
          <motion.div
            variants={item}
            className="mx-auto mt-8 max-w-[560px] rounded-[var(--radius-card)] border border-[color-mix(in_oklab,var(--text-tertiary)_25%,transparent)] bg-[var(--surface)] p-6"
          >
            <ul className="flex flex-col gap-3">
              {stack.lineas.map((l, i) => (
                <li key={i} className="flex items-start justify-between gap-4 text-[16px]">
                  <span className="flex items-start gap-3 text-[var(--text-primary)]">
                    <CheckCustom />
                    <span>{l.resultado}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">{l.valor}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-[color-mix(in_oklab,var(--text-tertiary)_25%,transparent)] pt-4 text-right">
              <p className="text-[16px] text-[var(--text-secondary)]">
                Valor total: <span className="tabular-nums line-through">{stack.totalTachado}</span>
              </p>
              {stack.nota && (
                <p className="mt-1 text-[16px] font-semibold text-[var(--text-primary)]">{stack.nota}</p>
              )}
            </div>
          </motion.div>
        )}

        {/* Cards: ANUAL PRIMERO en el DOM — en mobile apilado arriba, nunca scroll horizontal */}
        <div className="mx-auto mt-10 grid max-w-[880px] grid-cols-1 items-start gap-6 md:grid-cols-2">
          {/* ── ANUAL (recomendado): hairline 2px + fondo acento sutil + sombra tintada ── */}
          <motion.div variants={item} className="relative md:-translate-y-2">
            {anual.badge && (
              <span className="absolute -top-[10px] left-1/2 z-10 -translate-x-1/2 rounded-full border border-[color-mix(in_oklab,var(--accent)_25%,transparent)] bg-[var(--accent)] px-3 py-1 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--on-accent)]">
                {anual.badge}
              </span>
            )}
            <Hairline emphasis surface="surface" className="shadow-[0_12px_36px_color-mix(in_oklab,var(--accent)_16%,transparent)]">
              {/* Dispositivo propio ("Pista de trabajo") en la
                  card recomendada — antes solo vivía en el mockup del hero. */}
              <div
                className="tarjeta-acento p-6 md:p-7"
                style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 20px 100%, 0 calc(100% - 20px))' }}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[18px] font-semibold text-[var(--text-primary)]">{anual.nombre}</h3>
                  {trialDias !== undefined && <TrialBadge dias={trialDias} />}
                </div>
                <div className="mt-4">
                  <Precio plan={anual} />
                  <p className="mt-2 text-[16px] font-semibold text-[var(--accent-text)]">{anual.ahorro}</p>
                  {/* El total anual nunca se esconde: es lo que realmente se cobra. */}
                  <p className="mt-1 text-[16px] text-[var(--text-secondary)]">{anual.totalAnual}</p>
                </div>
                <Features items={anual.features} origen="Oferta → anual" />
                <div className="mt-6">
                  <CtaButton href={anual.ctaHref} fullMobile id={anual.ctaId}>
                    {anual.ctaLabel}
                  </CtaButton>
                  {garantiaCorta && (
                    <p className="mt-2 text-center text-[16px] text-[var(--text-secondary)]">{garantiaCorta}</p>
                  )}
                </div>
              </div>
            </Hairline>
          </motion.div>

          {/* ── MENSUAL: card base, CTA outline — menos peso visual ── */}
          <motion.div
            variants={item}
            className="tarjeta rounded-[var(--radius-card)] border border-[color-mix(in_oklab,var(--text-tertiary)_28%,transparent)] p-6 md:p-7"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[18px] font-semibold text-[var(--text-primary)]">{mensual.nombre}</h3>
              {trialDias !== undefined && <TrialBadge dias={trialDias} />}
            </div>
            <div className="mt-4">
              <Precio plan={mensual} />
              {/* Recordatorio corto del anual — evita que en mobile haya que
                  scrollear hacia arriba para comparar (usabilidad, 6ª pasada) */}
              <p className="mt-1 text-[16px] text-[var(--text-secondary)]">
                El anual sale en {anual.precioMes}/mes
              </p>
            </div>
            <Features items={mensual.features} origen="Oferta → mensual" />
            <div className="mt-6">
              <CtaButton href={mensual.ctaHref} variant="outline" fullMobile id={mensual.ctaId}>
                {mensual.ctaLabel}
              </CtaButton>
            </div>
            {garantiaCorta && (
              <p className="mt-2 text-center text-[16px] text-[var(--text-secondary)]">{garantiaCorta}</p>
            )}
          </motion.div>
        </div>
      </motion.div>
    </SectionShell>
  );
}
