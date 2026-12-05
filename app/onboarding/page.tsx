'use client';

// Onboarding estratégico. Cuatro pantallas, un botón principal por pantalla:
//  1. Promesa y oficio            (compromiso: oficio)
//  2. Tipo de trabajo             (compromiso: qué trabajo cotiza; personaliza la cotización)
//  3. Primera cotización armada   (momento "ajá": se guarda de verdad, COT-0001)
//  4. Objeciones                  (seguridad, tiempo, garantía) → /paywall
// No se piden datos de clientes: el nombre del cliente se pone al mandar la cotización.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronDown, Check, CheckCircle2 } from 'lucide-react';
import { getDemoSession, setDemoSession } from '@/lib/demoSession';
import { Ilustracion, tipoDeOficio } from '@/components/app/Ilustraciones';
import { Logo } from '@/components/app/Marca';
import { AlContinuar } from '@/components/legal/AlContinuar';
import { registrarEvento } from '@/lib/analitica';
import { crearPrimeraCotizacion, guardarAjustes, tieneAjustesGuardados, type Cotizacion } from '@/lib/appData';
import { calcularTotales } from '@/lib/calculos';
import { CUPO_GRATIS, GARANTIA_DIAS, PAISES, camposDePais, formatearMoneda, paisDetectado, type Ajustes } from '@/lib/plantilla';
import { OFICIOS_ONBOARDING, tipoDeTrabajo, tiposDeOficio } from '@/lib/trabajos';
import { useAjustes } from '@/lib/useAjustes';
import { useCountUp } from '@/lib/useCountUp';
import { haptico } from '@/lib/sensacion';

const PASOS = ['oficio', 'trabajo', 'cotizacion', 'objeciones'] as const;
const ULTIMO_PASO = PASOS.length - 1;
const TAP = { scale: 0.97 };

const cutCorner = {
  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 20px 100%, 0 calc(100% - 20px))',
} as const;

/** Hairline degradé horizontal: separador con borde real, nunca una línea sólida plana. */
function HairlineSeparador({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={className}
      style={{
        height: 1,
        backgroundImage: 'linear-gradient(90deg, transparent, color-mix(in oklab, var(--accent) 45%, transparent), transparent)',
      }}
    />
  );
}

/** El total cuenta desde 0 cuando aparece la cotización: el dato héroe nunca aparece estático. */
function CifraTotal({ valor, ajustes }: { valor: number; ajustes: Pick<Ajustes, 'moneda' | 'locale'> }) {
  const n = useCountUp(valor, 700);
  return <>{formatearMoneda(n, ajustes)}</>;
}

export default function Onboarding() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const ajustesBase = useAjustes();
  // El país define impuesto, prefijo de WhatsApp y acento del dictado. La primera vez se propone con la zona
  // horaria del teléfono (nada sale del dispositivo) y la persona lo confirma o lo cambia aquí mismo.
  const [ajustesPais, setAjustesPais] = useState<Ajustes | null>(null);
  const ajustes = ajustesPais ?? ajustesBase;
  useEffect(() => {
    if (tieneAjustesGuardados()) return;
    const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setAjustesPais(guardarAjustes(camposDePais(paisDetectado(zona, navigator.language))));
  }, []);
  function cambiarPais(codigo: string) {
    setAjustesPais(guardarAjustes(camposDePais(codigo)));
  }
  const [paso, setPaso] = useState(0);
  const [oficio, setOficio] = useState<string | null>(null);
  const [oficioOtro, setOficioOtro] = useState('');
  const [mostrarOtro, setMostrarOtro] = useState(false);
  const [hintOtro, setHintOtro] = useState(false);
  const [tipoId, setTipoId] = useState<string | null>(null);
  const [negocio, setNegocio] = useState('');
  const [creada, setCreada] = useState<Cotizacion | null>(null);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  useEffect(() => {
    const sesion = getDemoSession();
    if (!sesion?.email) router.replace('/registro');
    // Llegó desde la página de su oficio (/plomeros…): queda marcado; un toque lo confirma o elige otro.
    else if ((OFICIOS_ONBOARDING as readonly string[]).includes(sesion.oficio)) setOficio(sesion.oficio);
  }, [router]);

  // Medición local del embudo (no envía nada si no hay analítica activa): qué paso se alcanza y cuál se abandona.
  useEffect(() => {
    registrarEvento('onboarding_paso', { paso: PASOS[paso] });
  }, [paso]);

  // Progreso con punto de partida visible (~10 %), nunca 0 %.
  const progreso = 10 + (paso / ULTIMO_PASO) * 90;
  const tipos = tiposDeOficio(oficio);
  const tipo = tipoDeTrabajo(oficio, tipoId);
  const totales = calcularTotales(
    tipo.conceptos.map((c) => ({ cantidad: 1, precio: c.precio })),
    ajustes.impuestoTasa,
    ajustes.moneda,
  );
  const negocioMostrado = negocio.trim() || 'Tu negocio';

  function elegirOficio(o: string) {
    setOficio(o);
    setTipoId(null);
    setDemoSession({ oficio: o });
    setTimeout(() => setPaso(1), 300); // pausa visible antes de avanzar
  }

  function confirmarOtroOficio() {
    if (!oficioOtro.trim()) {
      setHintOtro(true);
      return;
    }
    elegirOficio(oficioOtro.trim());
  }

  function continuarDesdeTrabajo() {
    if (!tipoId) return;
    setDemoSession({ trabajo: tipoId });
    setPaso(2);
  }

  function guardarPrimeraCotizacion() {
    if (creada) return;
    let nueva: Cotizacion;
    try {
      nueva = crearPrimeraCotizacion(oficio, tipo.conceptos);
    } catch {
      setErrorGuardar('No hay espacio en este dispositivo para guardarla. Libera espacio e inténtalo de nuevo.');
      haptico('error');
      return;
    }
    // La cotización ya existe: un fallo al anotar el negocio o el contador no debe impedir verla.
    try {
      const s = getDemoSession();
      setDemoSession({
        negocio: negocio.trim(),
        ...(s?.plan === 'gratis' ? { cotizacionesEsteMes: s.cotizacionesEsteMes + 1 } : {}),
      });
    } catch {
      /* la cotización está guardada; no se duplica al reintentar */
    }
    registrarEvento('cotizacion_creada', { origen: 'onboarding', items: tipo.conceptos.length });
    haptico('ok');
    setErrorGuardar(null);
    setCreada(nueva);
  }

  function atras() {
    if (paso === 0) return router.push('/registro');
    if (paso === 2 && creada) return; // una cotización guardada no se rehace desde aquí
    setPaso((p) => Math.max(0, p - 1));
  }

  function terminarOnboarding() {
    registrarEvento('onboarding_completado', { conCotizacion: creada !== null });
    setDemoSession({ onboardingCompleto: true });
    router.push('/paywall');
  }

  const variants = {
    enter: { opacity: 0, x: reduce ? 0 : 40 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: reduce ? 0 : -24 },
  };

  return (
    <main className="plano relative flex min-h-dvh flex-col bg-[var(--bg)] px-5 py-6 text-[var(--text-primary)] [font-family:var(--font-body)]">
      {/* Fondo con profundidad: mesh sutil del acento, mismo patrón que la landing. */}
      <div
        aria-hidden="true"
        className="cy-glow pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(700px 420px at 50% 0%, color-mix(in oklab, var(--accent) 38%, transparent) 0%, transparent 60%), ' +
            'radial-gradient(680px 520px at 100% 100%, color-mix(in oklab, var(--accent) 26%, transparent) 0%, transparent 70%)',
        }}
      />
      <div className="flex items-center gap-2 pb-6 text-[16px] font-semibold">
        <Logo tamano={22} icono />
      </div>

      <div className="flex h-11 items-center gap-3">
        <motion.button
          whileTap={reduce ? undefined : TAP}
          type="button"
          aria-label={paso === 0 ? 'Volver al registro' : 'Atrás'}
          disabled={paso === 2 && creada !== null}
          onClick={atras}
          className="flex size-11 shrink-0 items-center justify-center text-[var(--text-secondary)] [touch-action:manipulation] disabled:opacity-40"
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </motion.button>
        <div
          role="progressbar"
          aria-label="Avance del inicio"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progreso)}
          className="h-[3px] w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--text-tertiary)_15%,transparent)]"
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[color-mix(in_oklab,var(--accent)_55%,var(--text-primary))]"
            animate={{ width: `${progreso}%` }}
            transition={{ duration: reduce ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-start pt-8 pb-8">
        <AnimatePresence mode="wait">
          {paso === 0 && (
            <motion.div key="oficio" variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: reduce ? 0 : 0.3 }} className="flex flex-1 flex-col justify-center">
              <h1 className="text-balance text-[28px] font-bold uppercase leading-[1.1] [font-family:var(--font-display)]">
                Cotiza tu trabajo <span className="texto-acento">en pocos minutos</span>
              </h1>
              <p className="mt-3 text-[16px] leading-snug text-[var(--text-secondary)]">
                Elige tu oficio. Verás un ejemplo de cotización y podrás ajustar sus precios.
              </p>

              <div className="mt-6">
                <label htmlFor="pais-onboarding" className="text-[16px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Tu país
                </label>
                <select
                  id="pais-onboarding"
                  value={ajustes.pais}
                  onChange={(e) => cambiarPais(e.target.value)}
                  aria-describedby="pais-ayuda"
                  className="mt-2 h-12 w-full rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] font-semibold outline-none focus-visible:border-[var(--accent)]"
                >
                  {PAISES.map((p) => (
                    <option key={p.codigo} value={p.codigo}>{p.nombre}</option>
                  ))}
                </select>
                <p id="pais-ayuda" className="mt-1.5 text-[16px] leading-snug text-[var(--text-secondary)]">
                  {ajustes.impuestoTasa > 0 ? `${ajustes.impuestoNombre} del ${ajustes.impuestoTasa}%` : 'Sin impuesto'} y WhatsApp +{ajustes.prefijoTelefono}. Lo cambias cuando quieras en Negocio.
                </p>
              </div>

              <p id="pregunta-oficio" className="mt-8 text-[16px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                ¿Cuál es tu oficio?
              </p>
              <div role="group" aria-labelledby="pregunta-oficio" className="mt-3 flex flex-col gap-3">
                {OFICIOS_ONBOARDING.map((nombre, i) => (
                  <motion.button
                    key={nombre}
                    initial={reduce ? undefined : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: reduce ? 0 : i * 0.06, duration: reduce ? 0 : 0.3 }}
                    whileTap={reduce ? undefined : TAP}
                    type="button"
                    onClick={() => elegirOficio(nombre)}
                    aria-pressed={oficio === nombre}
                    style={cutCorner}
                    className={`flex h-24 items-stretch justify-between gap-3 overflow-hidden border-l-[3px] pl-0 pr-4 text-[18px] font-semibold transition-colors [touch-action:manipulation] ${
                      oficio === nombre
                        ? 'border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_10%,transparent)]'
                        : 'border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)]'
                    }`}
                  >
                    <span className="flex min-w-0 items-stretch gap-3">
                      <Ilustracion tipo={tipoDeOficio(nombre)} className="w-32 shrink-0" />
                      <span className="flex items-center">{nombre}</span>
                    </span>
                    {oficio === nombre && <Check size={20} color="var(--accent)" aria-hidden="true" className="self-center" />}
                  </motion.button>
                ))}
              </div>

              <button
                type="button"
                aria-expanded={mostrarOtro}
                onClick={() => setMostrarOtro((v) => !v)}
                className="mt-3 flex h-11 items-center gap-1 self-start text-[16px] font-medium text-[var(--text-secondary)] underline decoration-[color-mix(in_oklab,var(--text-tertiary)_50%,transparent)] underline-offset-4"
              >
                {mostrarOtro ? 'Cerrar' : 'Otro oficio (escríbelo)'}
                <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${mostrarOtro ? 'rotate-180' : ''}`} />
              </button>
              {mostrarOtro && (
                <div className="flex flex-col gap-3">
                  <label htmlFor="oficio-otro" className="sr-only">Tu oficio</label>
                  <input
                    id="oficio-otro"
                    autoFocus
                    value={oficioOtro}
                    onChange={(e) => {
                      setOficioOtro(e.target.value);
                      if (hintOtro) setHintOtro(false);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && confirmarOtroOficio()}
                    placeholder="Ej. Carpintero"
                    aria-describedby={hintOtro ? 'hint-oficio-otro' : undefined}
                    style={cutCorner}
                    className="h-14 border-l-[3px] border-[color-mix(in_oklab,var(--text-tertiary)_45%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]"
                  />
                  {hintOtro && <p id="hint-oficio-otro" className="text-[16px] text-[var(--color-error)]">Escribe tu oficio para continuar.</p>}
                  <button
                    type="button"
                    onClick={confirmarOtroOficio}
                    className="flex h-14 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] [touch-action:manipulation]"
                  >
                    Continuar
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {paso === 1 && (
            <motion.div key="trabajo" variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: reduce ? 0 : 0.3 }} className="flex flex-1 flex-col pb-[calc(88px+env(safe-area-inset-bottom))]">
              <h1 className="text-balance text-[28px] font-bold uppercase leading-[1.1] [font-family:var(--font-display)]">
                ¿Qué trabajo <span className="texto-acento">cotizas más</span>?
              </h1>
              <p className="mt-3 text-[16px] leading-snug text-[var(--text-secondary)]">
                Elige un trabajo habitual. Usaremos precios de ejemplo que después cambias por los tuyos.
              </p>

              <div role="radiogroup" aria-label="Tipo de trabajo" className="mt-6 flex flex-col gap-3">
                {tipos.map((t) => {
                  const seleccionado = tipoId === t.id;
                  const totalTipo = t.conceptos.reduce((acc, c) => acc + c.precio, 0);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={seleccionado}
                      onClick={() => setTipoId(t.id)}
                      style={cutCorner}
                      className={`flex min-h-20 items-center justify-between gap-3 border-l-[3px] px-4 py-3 text-left transition-colors [touch-action:manipulation] ${
                        seleccionado
                          ? 'border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_10%,transparent)]'
                          : 'border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)]'
                      }`}
                    >
                      <span>
                        <span className="block text-[18px] font-semibold">{t.nombre}</span>
                        <span className="mt-0.5 block text-[16px] text-[var(--text-secondary)]">
                          {t.conceptos.length} conceptos · {formatearMoneda(totalTipo, ajustes)}
                        </span>
                      </span>
                      {seleccionado && <Check size={20} color="var(--accent)" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>

              <div className="tarjeta mt-5 p-4" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }} aria-live="polite">
                {tipoId ? (
                  <>
                    <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-tertiary)]">Lo que va en tu cotización</p>
                    <HairlineSeparador className="mt-3" />
                    <ul className="mt-3 flex flex-col gap-2 text-[16px]">
                      {tipo.conceptos.map((c) => (
                        <li key={c.nombre} className="flex justify-between gap-4">
                          <span>{c.nombre}</span>
                          <span className="tabular-nums text-[var(--text-secondary)]">{formatearMoneda(c.precio, ajustes)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="text-[16px] text-[var(--text-secondary)]">Elige un trabajo para ver qué incluye tu cotización.</p>
                )}
              </div>

              <div className="sticky bottom-4 z-10 mt-6">
                <button
                  type="button"
                  disabled={!tipoId}
                  onClick={continuarDesdeTrabajo}
                  className="flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] shadow-[0_8px_30px_color-mix(in_oklab,var(--accent)_30%,transparent)] [touch-action:manipulation] disabled:border disabled:border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] disabled:bg-[var(--surface-2)] disabled:bg-none! disabled:text-[var(--text-secondary)] disabled:shadow-none!"
                >
                  {tipoId ? 'Continuar' : 'Elige un trabajo para continuar'}
                </button>
              </div>
            </motion.div>
          )}

          {paso === 2 && (
            <motion.div key="cotizacion" variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: reduce ? 0 : 0.3 }} className="flex flex-1 flex-col pb-[calc(140px+env(safe-area-inset-bottom))]">
              <h1 className="text-balance text-[28px] font-bold uppercase leading-[1.1] [font-family:var(--font-display)]">
                Así queda <span className="texto-acento">tu primera cotización</span>
              </h1>
              <p className="mt-3 text-[16px] leading-snug text-[var(--text-secondary)]">
                Ejemplo de {tipo.nombre.toLowerCase()}. Revisa estos precios en Precios antes de enviarla a un cliente.
              </p>

              {/* El aviso de guardado va en el flujo, arriba: bajo el botón fijo no se leía. */}
              {creada ? (
                <p role="status" className="mt-4 flex items-start gap-2 text-[16px] leading-snug text-[var(--text-secondary)]">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                  <span>Guardada como ejemplo. Ajusta los precios y añade el cliente antes de compartirla.</span>
                </p>
              ) : (
                <p className="mt-4 text-[16px] leading-snug text-[var(--text-secondary)]">
                  Al guardarla, ya cuenta para tu plan gratis de este mes.
                </p>
              )}

              {!creada && (
                <div className="mt-5">
                  <label htmlFor="negocio-onb" className="block text-[16px] font-medium text-[var(--text-secondary)]">
                    Nombre de tu negocio (opcional)
                  </label>
                  <input
                    id="negocio-onb"
                    value={negocio}
                    onChange={(e) => setNegocio(e.target.value)}
                    placeholder="Ej. Eléctrica Marco"
                    autoComplete="organization"
                    className="mt-2 h-14 w-full rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]"
                  />
                </div>
              )}

              <article aria-label="Vista previa de la cotización" className="tarjeta-acento mt-5 p-5" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
                <p className="text-[22px] font-bold uppercase [font-family:var(--font-display)]">{negocioMostrado}</p>
                <p className="mt-1 text-[16px] text-[var(--text-secondary)]">
                  Cotización · {tipo.nombre}
                  {creada && <span className="font-semibold text-[var(--text-primary)]"> · {creada.numero}</span>}
                </p>
                <HairlineSeparador className="mt-4" />
                <ul className="mt-4 flex flex-col gap-2 text-[16px]">
                  {tipo.conceptos.map((c, i) => (
                    <motion.li
                      key={c.nombre}
                      initial={reduce ? false : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: reduce ? 0 : 0.15 + i * 0.18, duration: reduce ? 0 : 0.3, ease: [0.2, 0.8, 0.2, 1] }}
                      className="flex justify-between gap-4"
                    >
                      <span>{c.nombre}</span>
                      <span className="tabular-nums text-[var(--text-secondary)]">{formatearMoneda(c.precio, ajustes)}</span>
                    </motion.li>
                  ))}
                </ul>
                {totales.impuestoTasa > 0 && (
                  <div className="mt-3 flex justify-between text-[16px] text-[var(--text-secondary)]">
                    <span>
                      {ajustes.impuestoNombre} ({totales.impuestoTasa}%)
                    </span>
                    <span className="tabular-nums">{formatearMoneda(totales.impuesto, ajustes)}</span>
                  </div>
                )}
                <HairlineSeparador className="mt-4" />
                <div className="flex items-baseline justify-between pt-3">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">Total</span>
                  <span className="text-[22px] font-bold tabular-nums text-[var(--accent-text)] [font-family:var(--font-display)]">
                    <CifraTotal valor={totales.total} ajustes={ajustes} />
                  </span>
                </div>
              </article>

              {errorGuardar && (
                <p role="alert" className="mt-3 text-[16px] text-[var(--color-error)]">
                  {errorGuardar}
                </p>
              )}

              <div className="sticky bottom-4 z-10 mt-6 flex flex-col gap-2">
                {creada ? (
                  <button
                    type="button"
                    onClick={() => setPaso(3)}
                    className="flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] shadow-[0_8px_30px_color-mix(in_oklab,var(--accent)_30%,transparent)] [touch-action:manipulation]"
                  >
                    Continuar
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={guardarPrimeraCotizacion}
                      className="flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] shadow-[0_8px_30px_color-mix(in_oklab,var(--accent)_30%,transparent)] [touch-action:manipulation]"
                    >
                      Guardar mi primera cotización
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaso(3)}
                      className="flex h-11 items-center justify-center text-[16px] font-medium text-[var(--text-secondary)] underline decoration-[color-mix(in_oklab,var(--text-tertiary)_60%,transparent)] underline-offset-4"
                    >
                      Hacerlo después
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          )}

          {paso === 3 && (
            <motion.div key="objeciones" variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: reduce ? 0 : 0.3 }} className="flex flex-1 flex-col pb-[calc(88px+env(safe-area-inset-bottom))]">
              <h1 className="text-balance text-[28px] font-bold uppercase leading-[1.1] [font-family:var(--font-display)]">
                Antes de <span className="texto-acento">elegir un plan</span>
              </h1>

              <div className="mt-6 flex flex-col gap-3">
                <section className="tarjeta p-4" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
                  <h2 className="text-[18px] font-semibold">¿Es seguro?</h2>
                  <p className="mt-2 text-[16px] leading-snug text-[var(--text-secondary)]">
                    Tus precios, clientes y cotizaciones se guardan en este teléfono. Al crear tu cuenta no te pedimos datos de tus clientes.
                  </p>
                </section>
                <section className="tarjeta p-4" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
                  <h2 className="text-[18px] font-semibold">¿Tengo tiempo?</h2>
                  <p className="mt-2 text-[16px] leading-snug text-[var(--text-secondary)]">
                    Sí. Dictas el trabajo en el sitio, revisas el total y mandas el PDF por WhatsApp en pocos minutos, antes de irte.
                  </p>
                </section>
                <section className="tarjeta p-4" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
                  <h2 className="text-[18px] font-semibold">¿Y si no me sirve?</h2>
                  <p className="mt-2 text-[16px] leading-snug text-[var(--text-secondary)]">
                    Garantía de {GARANTIA_DIAS} días: si el plan no te sirve, pides la devolución. Las condiciones están en{' '}
                    <Link href="/reembolsos" className="inline-flex min-h-11 items-center font-semibold text-[var(--accent-text)] underline">
                      Reembolsos
                    </Link>
                    .
                  </p>
                </section>
              </div>

              <p className="mt-4 text-[16px] leading-snug text-[var(--text-secondary)]">
                Si no eliges un plan, sigues con {CUPO_GRATIS} cotizaciones gratis al mes.
              </p>

              <div className="sticky bottom-4 z-10 mt-6">
                <motion.button
                  whileTap={reduce ? undefined : TAP}
                  type="button"
                  onClick={terminarOnboarding}
                  className="flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] shadow-[0_8px_30px_color-mix(in_oklab,var(--accent)_30%,transparent)] [touch-action:manipulation]"
                >
                  Ver mis planes
                </motion.button>
              </div>
              <AlContinuar className="mt-3" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
