'use client';

// Dictar cotización: dictas (o escribes) el trabajo, el Parte de Voz lo cruza
// con tu lista de precios (lib/parte-de-voz.ts, local) y pasas a la pantalla de
// revisión. Solo al confirmar se crea la cotización; nunca se envía nada.
//
// DICTADO — leer antes de desplegar: usa el reconocimiento de voz del propio
// NAVEGADOR (Web Speech API: SpeechRecognition / webkitSpeechRecognition).
// En algunos navegadores (p. ej. Chrome) ese reconocimiento envía el audio a
// un servicio remoto del navegador; en otros funciona en el dispositivo o no
// existe. La plantilla no guarda ni transmite el audio por su cuenta. Quien
// compre la plantilla puede reemplazar `iniciarDictado` por su propio servicio
// de transcripción sin tocar el resto: la pantalla
// solo necesita que el servicio entregue texto. Si el dictado no está
// disponible o falla, la persona escribe en el mismo campo y todo sigue igual.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, Mic, Square } from 'lucide-react';
import { getDemoSession, setDemoSession } from '@/lib/demoSession';
import {
  crearCotizacion,
  getClientes,
  getOCrearClientePorNombre,
  getPrecios,
  type Cliente,
  type PriceItem,
} from '@/lib/appData';
import { CUPO_GRATIS } from '@/lib/plantilla';
import { haptico } from '@/lib/sensacion';
import { registrarEvento } from '@/lib/analitica';
import { interpretarParte, type ResultadoParte } from '@/lib/parte-de-voz';
import { useAjustes } from '@/lib/useAjustes';
import { RESORTE } from '@/lib/movimiento';
import { Entrada } from '@/components/app/Ui';
import { RevisionCotizacion, type DatosConfirmados } from '@/components/app/RevisionCotizacion';

interface FragmentoVoz {
  isFinal: boolean;
  [i: number]: { transcript: string };
}
interface EventoVoz {
  resultIndex: number;
  results: { length: number; [i: number]: FragmentoVoz };
}
interface ReconocedorVoz {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: EventoVoz) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type ConstructorVoz = new () => ReconocedorVoz;

function constructorDeVoz(): ConstructorVoz | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: ConstructorVoz; webkitSpeechRecognition?: ConstructorVoz };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERRORES_VOZ: Record<string, string> = {
  'not-allowed': 'No tenemos permiso para usar el micrófono. Actívalo en tu navegador o escribe el trabajo abajo.',
  'service-not-allowed': 'Tu navegador no permite dictar en esta página. Escribe el trabajo abajo.',
  'no-speech': 'No alcanzamos a escucharte. Inténtalo de nuevo o escribe el trabajo abajo.',
  'audio-capture': 'No encontramos un micrófono. Escribe el trabajo abajo.',
  network: 'El dictado de tu navegador necesita internet y no pudo conectarse. Escribe el trabajo abajo.',
  'language-not-supported': 'Tu navegador no entiende ese idioma de dictado. Escribe el trabajo abajo.',
};

export default function Dictar() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const ajustes = useAjustes();
  const [cargado, setCargado] = useState(false);
  const [precios, setPrecios] = useState<PriceItem[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [limiteAlcanzado, setLimiteAlcanzado] = useState(false);
  const [vozDisponible, setVozDisponible] = useState(false);
  const [escuchando, setEscuchando] = useState(false);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoParte | null>(null);
  const [procesando, setProcesando] = useState(false);
  // Intensidad 0–1 del orbe: sube cada vez que el reconocedor entrega texto y decae sola (no usa el micrófono aparte).
  const [nivel, setNivel] = useState(0);
  const reconocedor = useRef<ReconocedorVoz | null>(null);

  useEffect(() => {
    const s = getDemoSession();
    if (!s?.onboardingCompleto) {
      router.replace(s?.email ? '/onboarding' : '/registro');
      return;
    }
    const timer = window.setTimeout(() => {
      setLimiteAlcanzado(s.plan === 'gratis' && s.cotizacionesEsteMes >= CUPO_GRATIS);
      setPrecios(getPrecios());
      setClientes(getClientes());
      setVozDisponible(constructorDeVoz() !== null);
      setCargado(true);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      reconocedor.current?.abort();
    };
  }, [router]);

  useEffect(() => {
    if (!escuchando) return;
    const t = window.setInterval(() => setNivel((n) => (n < 0.05 ? 0 : n * 0.82)), 110);
    return () => {
      window.clearInterval(t);
      setNivel(0);
    };
  }, [escuchando]);

  // Lo que vamos entendiendo mientras se dicta o se escribe (el intérprete es local y puro).
  const entendido = useMemo(() => (texto.trim() && precios.length ? interpretarParte(texto, precios) : null), [texto, precios]);

  function iniciarDictado() {
    const Ctor = constructorDeVoz();
    if (!Ctor) {
      setAviso('Tu navegador no permite dictar aquí. Escribe el trabajo abajo y lo armamos igual.');
      return;
    }
    setAviso(null);
    const base = texto.trim() ? `${texto.trim()} ` : '';
    let finales = '';
    try {
      const r = new Ctor();
      r.lang = ajustes.idiomaVoz;
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e) => {
        let provisional = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const fragmento = e.results[i];
          if (fragmento.isFinal) finales += `${fragmento[0].transcript} `;
          else provisional += fragmento[0].transcript;
        }
        setTexto(`${base}${finales}${provisional}`.replace(/\s+/g, ' ').trimStart());
        setNivel(1);
      };
      r.onerror = (e) => {
        if (e.error !== 'aborted') setAviso(ERRORES_VOZ[e.error] ?? 'El dictado falló. Escribe el trabajo abajo y lo armamos igual.');
      };
      r.onend = () => setEscuchando(false);
      reconocedor.current = r;
      r.start();
      setEscuchando(true);
    } catch {
      setEscuchando(false);
      setAviso('No pudimos iniciar el dictado. Escribe el trabajo abajo y lo armamos igual.');
    }
  }

  function detenerDictado() {
    reconocedor.current?.stop();
    setEscuchando(false);
  }

  function armar() {
    reconocedor.current?.abort();
    setEscuchando(false);
    if (!texto.trim()) {
      setAviso('Dicta o escribe el trabajo para poder armarlo.');
      return;
    }
    const r = interpretarParte(texto, precios);
    if (r.items.length === 0 && r.noReconocidos.length === 0) {
      setAviso('No encontramos nada que armar con ese texto. Prueba con los nombres de tu lista de precios.');
      return;
    }
    setAviso(null);
    // "Procesando" breve y visible: la persona ve que el Parte está armando.
    setProcesando(true);
    window.setTimeout(() => {
      setProcesando(false);
      setResultado(r);
    }, reduce ? 0 : 600);
  }

  function confirmar(datos: DatosConfirmados): string | void {
    try {
      const s = getDemoSession();
      const cliente = getOCrearClientePorNombre(datos.clienteNombre);
      const nueva = crearCotizacion({
        clienteId: cliente.id,
        clienteNombre: cliente.nombre,
        items: datos.items,
        notas: datos.notas,
      });
      // El contador va aparte: si falla, la cotización ya creada no se pierde ni se duplica al reintentar.
      try {
        if (s && s.plan === 'gratis') setDemoSession({ cotizacionesEsteMes: s.cotizacionesEsteMes + 1 });
      } catch {
        /* sin almacenamiento para el contador: se sigue */
      }
      registrarEvento('cotizacion_creada', { origen: 'dictado', items: datos.items.length });
      haptico('ok');
      router.push(`/app/cotizacion/${nueva.id}`);
    } catch {
      return 'No hay espacio en este dispositivo para guardarla. Quita el logo en Negocio o borra cotizaciones viejas e inténtalo de nuevo.';
    }
  }

  const lineasIniciales = useMemo(
    () =>
      (resultado?.items ?? []).map((i, n) => ({
        key: `i${n}`,
        nombre: i.nombre,
        cantidad: i.cantidad,
        precio: i.precioUnitario,
        aviso: i.aviso,
      })),
    [resultado],
  );

  if (!cargado) return null;

  return (
    <main className="relative flex min-h-dvh flex-col bg-[var(--bg)] px-5 py-6 text-[var(--text-primary)] [font-family:var(--font-body)]">
      <div
        aria-hidden="true"
        className="cy-glow pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(700px 420px at 50% 0%, color-mix(in oklab, var(--accent) 30%, transparent) 0%, transparent 60%)',
        }}
      />
      {!resultado && (
        <div className="flex h-11 items-center gap-3">
          <button
            type="button"
            aria-label="Volver"
            onClick={() => router.push('/app')}
            className="flex size-11 items-center justify-center text-[var(--text-secondary)] [touch-action:manipulation]"
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
        </div>
      )}

      {limiteAlcanzado ? (
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col items-center justify-center pb-8 text-center">
          <h1 className="text-balance text-[22px] font-bold uppercase leading-[1.15] [font-family:var(--font-display)]">
            Llegaste al límite <span className="texto-acento">gratis</span> del mes
          </h1>
          <p className="mt-2 text-[16px] text-[var(--text-secondary)]">
            Ya usaste tus {CUPO_GRATIS} cotizaciones gratis de este mes. Con un plan pago, dictas sin límite.
          </p>
          <a
            href="/paywall"
            className="mt-8 flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] [touch-action:manipulation]"
          >
            Ver planes
          </a>
        </div>
      ) : resultado ? (
        <RevisionCotizacion
          lineasIniciales={lineasIniciales}
          pendientesIniciales={resultado.noReconocidos}
          precios={precios}
          clientes={clientes}
          clienteInicial=""
          clienteSugerido={resultado.clienteSugerido}
          onVolver={() => setResultado(null)}
          onConfirmar={confirmar}
        />
      ) : precios.length === 0 ? (
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col items-center justify-center pb-8 text-center">
          <h1 className="text-balance text-[22px] font-bold uppercase leading-[1.15] [font-family:var(--font-display)]">
            Primero guarda tus <span className="texto-acento">precios</span>
          </h1>
          <p className="mt-2 max-w-[32ch] text-[16px] text-[var(--text-secondary)]">
            Agrega tu lista de precios para empezar a dictar.
          </p>
          <a
            href="/app/precios"
            className="mt-8 flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] [touch-action:manipulation]"
          >
            Ir a mis precios
          </a>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center pb-8">
          <Entrada i={0} className="flex flex-col items-center text-center">
            <h1 className="text-balance text-[28px] font-bold uppercase leading-[1.15] [font-family:var(--font-display)]">
              <span className="texto-acento">Dicta</span> el trabajo
            </h1>
            <p className="mt-2 max-w-[32ch] text-[16px] text-[var(--text-secondary)]">
              Dicta el trabajo y revisa los precios antes de crearla.
            </p>

            <p
              role="status"
              aria-live="polite"
              className="mt-6 flex h-6 items-center gap-2 rounded-full bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] px-3 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--accent-text-tinta)]"
            >
              {procesando ? 'Armando tu cotización…' : escuchando ? '● Escuchando · toca para terminar' : texto.trim() ? 'Listo para armar' : vozDisponible ? 'Toca el micrófono para dictar' : 'Escribe el trabajo abajo'}
            </p>

            {vozDisponible ? (
              <>
                <div className="relative mt-4 flex size-44 items-center justify-center">
                  <motion.span
                    aria-hidden="true"
                    className="absolute size-40 rounded-full"
                    style={{ background: 'radial-gradient(circle, color-mix(in oklab, var(--accent) 38%, transparent) 0%, color-mix(in oklab, var(--accent) 10%, transparent) 55%, transparent 72%)' }}
                    animate={{ scale: escuchando && !reduce ? 1 + nivel * 0.28 : 1, opacity: escuchando ? 1 : 0.55 }}
                    transition={RESORTE.entrada}
                  />
                  {escuchando && !reduce && [0, 0.6].map((d) => (
                    <span
                      key={d}
                      aria-hidden="true"
                      className="cy-anim absolute size-24 rounded-full border-2 border-[var(--accent)]"
                      style={{ animation: `cy-pulso 1.8s ease-out ${d}s infinite` }}
                    />
                  ))}
                  <button
                    type="button"
                    disabled={procesando}
                    onClick={escuchando ? detenerDictado : iniciarDictado}
                    aria-label={escuchando ? 'Dejar de escuchar' : 'Empezar a dictar'}
                    className="orbe-boton relative flex size-24 items-center justify-center rounded-full disabled:opacity-60 [touch-action:manipulation]"
                  >
                    {escuchando ? (
                      <span aria-hidden="true" className="flex h-9 items-center gap-1">
                        {[0, 0.15, 0.3, 0.1, 0.25].map((d, i) => (
                          <span
                            key={i}
                            className="cy-anim h-9 w-1.5 origin-center rounded-full bg-[var(--on-accent)]"
                            style={{ animation: reduce ? undefined : `cy-onda 0.9s ease-in-out ${d}s infinite`, transform: reduce ? 'scaleY(0.7)' : undefined }}
                          />
                        ))}
                      </span>
                    ) : (
                      <Mic size={34} color="var(--on-accent)" strokeWidth={2.3} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-6 rounded-[var(--radius-button)] bg-[var(--surface-2)] px-4 py-3 text-left text-[16px] leading-snug text-[var(--text-secondary)]">
                Tu navegador no permite dictar aquí. Escribe el trabajo en el recuadro y lo armamos igual.
              </p>
            )}
          </Entrada>

          {aviso && (
            <p role="alert" className="mt-4 text-[16px] leading-snug text-[var(--color-error)]">
              {aviso}
            </p>
          )}

          <label htmlFor="parte-texto" className="mt-6 text-[16px] font-medium text-[var(--text-secondary)]">
            Lo que dijiste (puedes corregirlo)
          </label>
          <Entrada i={2} className="mt-2">
            <div
              className="bg-[var(--surface)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)]"
              style={{ borderLeft: '3px solid var(--accent)', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))' }}
            >
              <textarea
                id="parte-texto"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={4}
                placeholder="Ej. Dos tomacorrientes y un breaker, con mano de obra"
                className="block w-full resize-none bg-transparent p-4 text-[16px]"
                style={{ outline: 'none', boxShadow: 'none' }}
              />
            </div>
          </Entrada>

          <section aria-label="Lo que vamos entendiendo" className="mt-3 min-h-8">
            <ul className="flex flex-wrap gap-2">
              <AnimatePresence initial={false}>
                {(entendido?.items ?? []).map((it) => (
                  <motion.li
                    key={`${it.precioId}-${it.cantidad}`}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, scale: 0.7, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={RESORTE.celebracion}
                    className="flex min-h-8 items-center gap-1.5 rounded-full bg-[var(--chip-bg)] px-3 text-[16px] font-semibold text-[var(--accent-text)]"
                  >
                    <span className="cifra">{it.cantidad} ×</span> {it.nombre}
                  </motion.li>
                ))}
                {entendido && entendido.noReconocidos.length > 0 && (
                  <motion.li
                    key="pendientes"
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={RESORTE.entrada}
                    className="flex min-h-8 items-center rounded-full bg-[var(--surface-2)] px-3 text-[16px] font-semibold text-[var(--text-secondary)]"
                  >
                    {entendido.noReconocidos.length} por aclarar
                  </motion.li>
                )}
              </AnimatePresence>
            </ul>
          </section>

          <Entrada i={3}>
            {/* El orbe es el héroe mientras no hay texto; con texto, "Armar" pasa a ser la acción principal. */}
            <button
              type="button"
              onClick={armar}
              disabled={procesando}
              className={`mt-4 flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] text-[18px] font-semibold [touch-action:manipulation] ${
                texto.trim()
                  ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                  : 'border-2 border-[color-mix(in_oklab,var(--text-primary)_30%,transparent)] text-[var(--text-primary)]'
              }`}
            >
              Armar cotización
            </button>
            <p className="mt-3 text-center text-[16px] leading-snug text-[var(--text-tertiary)]">
              {vozDisponible
                ? 'Tu navegador procesa el audio (puede usar su servicio remoto). La plantilla no lo guarda.'
                : 'También puedes escribir el trabajo.'}
            </p>
          </Entrada>
        </div>
      )}
    </main>
  );
}
