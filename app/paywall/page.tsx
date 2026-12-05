'use client';

// Paywall. Los planes pagos traen una prueba de PRUEBA_DIAS días; el free tier
// permanente (3 cotizaciones al mes) sigue, por eso "Ahora no" se traduce en
// "seguir gratis" en vez de "cancela cuando quieras" con fecha de cobro. Titular = el deseo principal (verse tan
// profesional como una empresa grande); costo hundido visible = el nombre del
// negocio y la cotización que la persona acaba de dictar en el onboarding.
// Las tarjetas Anual y Mensual comparten el mismo dispositivo propio (esquina
// cortada + borde de acento) en vez del componente Hairline de
// components/landing/ui.tsx: envolverlas en Hairline sumaba su propio
// border-radius sobre el clip-path y desalineaba las esquinas entre ambas.

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { X, ShieldCheck } from 'lucide-react';
import { CheckCustom } from '@/components/landing/ui';
import { AlContinuar } from '@/components/legal/AlContinuar';
import { AHORRO_ANUAL, CHECKOUT, CUPO_GRATIS, GARANTIA_DIAS, MENSUAL_POR_ANO, PLANES, PRUEBA_DIAS, USD, pagoNoDisponible } from '@/lib/plantilla';
import { registrarEvento } from '@/lib/analitica';
import { LEGAL } from '@/lib/legal';
import { esPlanVisto, getDemoSession, getOrigen, getPlanVisto, setDemoSession, type DemoSession } from '@/lib/demoSession';

const CARD_CUT_CORNER = {
  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 16px 100%, 0 calc(100% - 16px))',
} as const;

/** Hairline degradé horizontal — mismo patrón que el onboarding, en un
 * punto neutro de la pantalla que no choca con el clip-path de las tarjetas. */
function HairlineSeparador({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={className}
      style={{
        height: 1,
        backgroundImage:
          'linear-gradient(90deg, transparent, color-mix(in oklab, var(--accent) 45%, transparent), transparent)',
      }}
    />
  );
}

const BENEFICIOS = [
  { texto: 'Cotizaciones sin límite' },
  { texto: 'Tu logo y color' },
  { texto: 'Mensajes de seguimiento para WhatsApp' },
] as const;
const TAP = { scale: 0.97 };

const PRODUCCION = process.env.NODE_ENV === 'production';

/** Cuenta 0 → target y formatea en USD con centavos — mismo patrón que el onboarding
 * (el dato héroe nunca aparece estático), aplicado a los precios. */
function useCountUpUSD(target: number, ms = 600): string {
  const [n, setN] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      setN(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      setN(p * target);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduce]);
  return USD(n);
}

export default function Paywall() {
  return (
    <Suspense fallback={null}>
      <PaywallContenido />
    </Suspense>
  );
}

function PaywallContenido() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduce = useReducedMotion();
  const [session, setSession] = useState<DemoSession | null>(null);
  const planUrl = searchParams.get('plan');
  const planInicial = planUrl === 'mensual' ? 'mensual' : 'anual';
  const [planElegido, setPlanElegido] = useState<'anual' | 'mensual'>(planInicial);
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState(false);
  const precioAnual = useCountUpUSD(PLANES.anual.mes);
  const precioMensual = useCountUpUSD(PLANES.mensual.mes);
  // Cada plan tiene su enlace de Hotmart: si falta el del plan elegido, en producción no se concede nada.
  const PAGO_NO_DISPONIBLE = pagoNoDisponible(planElegido, PRODUCCION);
  const SIN_ENLACE = !CHECKOUT[planElegido];

  useEffect(() => {
    const s = getDemoSession();
    if (!s?.onboardingCompleto) {
      router.replace(s?.email ? '/onboarding' : '/registro');
      return;
    }
    // Quien ya pagó no vuelve a ver la oferta (ni puede "bajarse" a gratis desde aquí).
    if (s.plan !== 'gratis') {
      router.replace('/app/negocio');
      return;
    }
    setSession(s);
    // Sin ?plan= en la URL, se respeta el plan que la persona venía viendo.
    const visto = getPlanVisto();
    if (!esPlanVisto(planUrl) && visto) setPlanElegido(visto);
  }, [router, planUrl]);

  function elegirPlan(plan: 'anual' | 'mensual') {
    if (pagoNoDisponible(plan, PRODUCCION)) return;
    setError(false);
    setConfirmando(true);
    // Con checkout de Hotmart configurado (NEXT_PUBLIC_HOTMART_CHECKOUT_*) se va a pagar allá; el plan lo
    // sube el webhook. Sin él, es modo demostración: se activa localmente y la pantalla lo dice.
    registrarEvento('plan_elegido', { plan });
    const url = CHECKOUT[plan];
    if (url) {
      // `sck` lleva el origen (utm) a Hotmart para atribuir la venta.
      const destino = new URL(url);
      const origen = getOrigen();
      if (origen) destino.searchParams.set('sck', origen);
      window.location.href = destino.toString();
      return;
    }
    try {
      setDemoSession({ plan });
      router.push('/app');
    } catch {
      // Aquí conecta el checkout real de Hotmart quien despliegue esta
      // plantilla — este catch cubre la heurística "errores con solución"
      // mientras tanto, sin fingir un pago que no está conectado.
      setConfirmando(false);
      setError(true);
    }
  }

  function seguirGratis() {
    router.push('/app');
  }

  if (!session) return null;

  const tap = reduce ? undefined : TAP;
  const stagger = { hidden: {}, visible: { transition: { staggerChildren: reduce ? 0 : 0.08 } } };
  const item = { hidden: { opacity: 0, y: reduce ? 0 : 12 }, visible: { opacity: 1, y: 0 } };

  return (
    <main className="relative flex min-h-dvh flex-col bg-[var(--bg)] px-5 py-5 text-[var(--text-primary)] [font-family:var(--font-body)]">
      {/* Fondo con profundidad (3 niveles), igual que onboarding y la landing:
          sin él, el fondo queda plano al quitar el Hairline. */}
      <div
        aria-hidden="true"
        className="cy-glow pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(650px 380px at 50% 0%, color-mix(in oklab, var(--accent) 20%, transparent) 0%, transparent 60%), ' +
            'radial-gradient(600px 460px at 100% 100%, color-mix(in oklab, var(--accent) 14%, transparent) 0%, transparent 65%)',
        }}
      />
      <button
        type="button"
        aria-label={`Ahora no: seguir con el plan gratis (${CUPO_GRATIS} cotizaciones al mes)`}
        onClick={seguirGratis}
        className="flex h-11 items-center gap-1.5 self-start pr-3 text-[16px] font-medium text-[var(--text-primary)]"
      >
        <X size={18} aria-hidden="true" /> Ahora no
      </button>

      <motion.div variants={stagger} initial="hidden" animate="visible" className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center pt-2">
        <motion.div variants={item}>
          <h1 className="text-balance text-[36px] font-bold leading-[1.05] [font-family:var(--font-display)]">
            Crea cotizaciones <span className="texto-acento">sin límite mensual.</span>
          </h1>

        </motion.div>

        {/* Tu cupo gratis de este mes, en una barra: pérdida concreta y personal, no genérica */}
        <motion.div variants={item} className="tarjeta-acento mt-5 p-4" style={CARD_CUT_CORNER}>
          <p className="flex items-baseline justify-between text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Tu cupo gratis de este mes
            <span className="tabular-nums text-[var(--text-primary)]">{Math.min(session.cotizacionesEsteMes, CUPO_GRATIS)} de {CUPO_GRATIS} usadas</span>
          </p>
          <div className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${CUPO_GRATIS}, minmax(0, 1fr))` }} aria-hidden="true">
            {Array.from({ length: CUPO_GRATIS }, (_, n) => n).map((n) => (
              <span key={n} className={`h-2 rounded-full ${n < session.cotizacionesEsteMes ? 'bg-[var(--accent)]' : 'bg-[color-mix(in_oklab,var(--text-primary)_18%,transparent)]'}`} />
            ))}
          </div>
          <p className="mt-3 text-[16px] leading-snug text-[var(--text-secondary)]">
            Con un plan: {BENEFICIOS.map((x) => x.texto.toLowerCase()).join(' · ')}.
          </p>
        </motion.div>

        

        <motion.div variants={item} className="relative mt-8">
          <span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border-2 border-[var(--bg)] bg-[var(--accent)] px-3 py-1 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--on-accent)]">
            MÁS AHORRO
          </span>
          <motion.button
            whileTap={tap}
            type="button"
            onClick={() => setPlanElegido('anual')}
            aria-pressed={planElegido === 'anual'}
            style={CARD_CUT_CORNER}
            className={`flex w-full items-start justify-between border p-4 text-left transition-colors ${
              planElegido === 'anual'
                ? 'tarjeta-acento border-[1.5px] border-[var(--accent)]'
                : 'tarjeta border-[color-mix(in_oklab,var(--text-primary)_28%,transparent)]'
            }`}
          >
            <div>
              <p className="text-[16px] font-semibold">Anual</p>
              <p className="mt-1 text-[16px] text-[var(--text-secondary)]">Equivale a</p>
              <p className="mt-1 flex items-baseline gap-1">
                <span className="text-[28px] font-bold tabular-nums [font-family:var(--font-display)]">{precioAnual}</span>
                <span className="text-[16px] text-[var(--text-secondary)]">/mes</span>
              </p>
              <p className="mt-1 text-[16px] font-semibold text-[var(--accent-text)]">{PLANES.anual.mesesGratis} meses gratis: ahorras {USD(AHORRO_ANUAL)}</p>
              <p className="mt-1 text-[16px] leading-snug text-[var(--text-secondary)]">
                Un pago de <b className="text-[var(--text-primary)]">{USD(PLANES.anual.ano)}</b> al año{' '}
                <span className="whitespace-nowrap">(mes a mes: <s className="tabular-nums">{USD(MENSUAL_POR_ANO)}</s>)</span>
              </p>
            </div>
            {planElegido === 'anual' && <CheckCustom />}
          </motion.button>
        </motion.div>

        <motion.button
          variants={item}
          whileTap={tap}
          type="button"
          onClick={() => setPlanElegido('mensual')}
          aria-pressed={planElegido === 'mensual'}
          style={CARD_CUT_CORNER}
          className={`mt-3 flex w-full items-start justify-between border p-4 text-left transition-colors ${
            planElegido === 'mensual'
              ? 'tarjeta-acento border-[1.5px] border-[var(--accent)]'
              : 'tarjeta border-[color-mix(in_oklab,var(--text-primary)_28%,transparent)]'
          }`}
        >
          <div>
            <p className="text-[16px] font-semibold">Mensual</p>
            <p className="mt-1 flex items-baseline gap-1">
              <span className="text-[28px] font-bold tabular-nums [font-family:var(--font-display)]">{precioMensual}</span>
              <span className="text-[16px] text-[var(--text-secondary)]">/mes</span>
            </p>
            <p className="mt-1 text-[16px] leading-snug text-[var(--text-secondary)]">Pagas mes a mes. En un año suma {USD(MENSUAL_POR_ANO)}.</p>
          </div>
          {planElegido === 'mensual' && <CheckCustom />}
        </motion.button>

        <motion.p variants={item} className="mt-3 text-center text-[16px] leading-snug text-[var(--text-secondary)]">
          Menos de <b className="text-[var(--text-primary)]">{USD(PLANES.mensual.diaTope)} al día</b>: un solo trabajo que ganes paga el mes.
        </motion.p>
        {PRUEBA_DIAS > 0 && (
          <motion.p variants={item} className="mt-1 text-center text-[16px] leading-snug text-[var(--text-secondary)]">
            Hotmart pide tu tarjeta y el primer cobro llega al terminar los {PRUEBA_DIAS} días.
          </motion.p>
        )}

        <AlContinuar className="mt-4" />

        {/* La entrada animada va en el contenedor: si el botón llevara `variants`, motion fijaría su opacidad en 1
            y anularía el estado disabled (disabled:opacity-50). */}
        <motion.div variants={item} className="sticky bottom-0 z-10 -mx-5 mt-5 w-[calc(100%+2.5rem)] bg-gradient-to-t from-[var(--bg)] from-75% to-transparent px-5 pb-4 pt-4">
        <motion.button
          whileTap={tap}
          type="button"
          disabled={confirmando || PAGO_NO_DISPONIBLE}
          onClick={() => elegirPlan(planElegido)}
          className="flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)] shadow-[0_8px_30px_color-mix(in_oklab,var(--accent)_25%,transparent)] [touch-action:manipulation] disabled:opacity-50"
        >
          {PAGO_NO_DISPONIBLE
            ? 'Pago no disponible aún'
            : confirmando
              ? (
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="cy-anim size-4 animate-spin rounded-full border-2 border-[var(--bg)] border-t-transparent" />
                  Activando tu plan…
                </span>
              )
              : planElegido === 'anual' ? `Elegir anual · ${USD(PLANES.anual.ano)}/año` : `Elegir mensual · ${precioMensual}/mes`}
        </motion.button>
        {PAGO_NO_DISPONIBLE && (
          <p role="status" className="mt-2 text-center text-[16px] leading-snug text-[var(--text-secondary)]">
            El pago todavía no está disponible. Sigues con el plan gratis: {CUPO_GRATIS} cotizaciones al mes.
          </p>
        )}
        {error && (
          <p className="mt-2 text-center text-[16px] text-[var(--color-error)]">
            No pudimos activar tu plan. Revisa tu conexión e intenta de nuevo.
          </p>
        )}
        {!PAGO_NO_DISPONIBLE && (
          <motion.p variants={item} className="mt-2 flex items-center justify-center gap-1.5 text-center text-[16px] text-[var(--text-secondary)]">
            <ShieldCheck size={13} color="var(--accent)" aria-hidden="true" />
            {/* Junto al botón: lo que más frena el pago. «Cancelas desde Hotmart» solo aparece cuando el
                alumno probó la cancelación (LEGAL.cancelacionConfirmada en lib/legal.ts). */}
            <span>
              <span className="font-semibold text-[var(--text-primary)]">
                {PRUEBA_DIAS > 0 && `${PRUEBA_DIAS} días gratis · `}Garantía de {GARANTIA_DIAS} días
              </span>
              {LEGAL.cancelacionConfirmada ? ' · Cancelas desde Hotmart' : ' · Pago seguro con Hotmart'}
            </span>
          </motion.p>
        )}
          {SIN_ENLACE && !PAGO_NO_DISPONIBLE && (
            <p className="mt-2 text-center text-[16px] leading-snug text-[var(--text-secondary)]">
              Solo en desarrollo. Modo demostración: aquí se conecta el checkout de Hotmart; por ahora no se cobra nada.
            </p>
          )}
        </motion.div>
      </motion.div>
    </main>
  );
}
