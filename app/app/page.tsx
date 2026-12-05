'use client';

// "Hoy" — el panel de un vistazo: lo que debes cobrar, lo cotizado en el mes,
// lo aceptado, y "Para seguir hoy": cotizaciones enviadas sin respuesta (el
// seguimiento es el gancho del producto). "Dictar cotización" queda fija sobre
// la barra inferior, al alcance del pulgar.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, Mic, PenLine, TrendingUp } from 'lucide-react';
import { getDemoSession, type DemoSession } from '@/lib/demoSession';
import { sembrarDatosSiHaceFalta, getCotizaciones, getPrecios, getClientes, type Cotizacion } from '@/lib/appData';
import { logrosMes, paraSeguirHoy, resumenMes } from '@/lib/panel';
import { CUPO_GRATIS, NOMBRE_APP, SEGUIMIENTO_DIAS, formatearMoneda, redondear } from '@/lib/plantilla';
import { useAjustes } from '@/lib/useAjustes';
import { useCountUp } from '@/lib/useCountUp';
import { BottomNav } from '@/components/app/BottomNav';
import { Ilustracion, tipoDeOficio } from '@/components/app/Ilustraciones';
import { Avatar, Entrada, EntradaItem, MensajeError, Skeleton } from '@/components/app/Ui';

const cutCorner = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 18px 100%, 0 calc(100% - 18px))' } as const;

const ESTADO_TEXTO: Record<Cotizacion['estado'], string> = { enviada: 'Enviada', aceptada: 'Aceptada', cobrada: 'Cobrada' };

function saludo(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export default function Hoy() {
  const router = useRouter();
  const ajustes = useAjustes();
  const [session, setSession] = useState<DemoSession | null>(null);
  const [cotizaciones, setCotizaciones] = useState<Cotizacion[] | null>(null);
  const [error, setError] = useState(false);
  const [conteos, setConteos] = useState({ precios: 0, clientes: 0 });

  function cargar() {
    try {
      setCotizaciones(getCotizaciones());
      setConteos({ precios: getPrecios().length, clientes: getClientes().length });
      setError(false);
    } catch {
      setError(true);
    }
  }

  useEffect(() => {
    const s = getDemoSession();
    if (!s?.onboardingCompleto) {
      router.replace(s?.email ? '/onboarding' : '/registro');
      return;
    }
    sembrarDatosSiHaceFalta(s.oficio || null);
    const t = window.setTimeout(() => {
      setSession(s);
      cargar();
    }, 0);
    return () => window.clearTimeout(t);
  }, [router]);

  const ahora = new Date();
  // Si la persona cambió de país/moneda, los totales no mezclan monedas: solo cuentan las de la moneda actual.
  const enMoneda = (cotizaciones ?? []).filter((c) => c.moneda === ajustes.moneda);
  const resumen = resumenMes(enMoneda, ahora);
  const seguir = paraSeguirHoy(enMoneda, ahora);
  const logros = logrosMes(enMoneda, ahora);
  // Sin esta lista, una cotización recién creada no tendría entrada desde Hoy hasta pasar el plazo de seguimiento.
  const recientes = [...enMoneda].sort((a, b) => b.fechaISO.localeCompare(a.fechaISO)).slice(0, 5);
  const porCobrarAnimado = useCountUp(resumen.porCobrar);
  const cotizadoAnimado = useCountUp(resumen.cotizado, 600);
  const enEsperaAnimado = useCountUp(resumen.enEspera, 600);
  const dinero = (v: number) => formatearMoneda(v, ajustes);
  // Si no hay nada aceptado por cobrar pero sí cotizaciones esperando respuesta, ese es el número que manda.
  const heroEsEspera = resumen.porCobrar === 0 && resumen.enEspera > 0;
  const textoPorCobrar = resumen.nPorCobrar === 0 ? 'Nada aceptado pendiente de cobro' : `${resumen.nPorCobrar} ${resumen.nPorCobrar === 1 ? 'trabajo aceptado' : 'trabajos aceptados'}, sin cobrar`;
  const textoPorCobrarCorto = resumen.nPorCobrar === 0 ? 'Nada aceptado aún' : `${resumen.nPorCobrar} ${resumen.nPorCobrar === 1 ? 'aceptado' : 'aceptados'}`;
  const textoEspera = `${resumen.nEnEspera} ${resumen.nEnEspera === 1 ? 'cotización enviada' : 'cotizaciones enviadas'}, sin respuesta`;
  const textoEsperaCorto = `${resumen.nEnEspera} ${resumen.nEnEspera === 1 ? 'cotización enviada' : 'cotizaciones enviadas'}`;

  if (!session) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-5 pt-6">
        <Skeleton filas={3} alto={96} />
      </div>
    );
  }
  const esPago = session.plan !== 'gratis';
  const restantes = Math.max(0, CUPO_GRATIS - session.cotizacionesEsteMes);

  const barraDictar = (
    // Bajo 480 px: el CTA ocupa todo el ancho y "Escribir" va debajo como fila propia (48 px).
    <div className="flex flex-col gap-2 bg-gradient-to-t from-[var(--bg)] from-70% to-transparent px-5 pb-2 pt-4 min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-3">
      <Link
        href="/app/dictar"
        className="flex h-14 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--text-primary)] transition-transform duration-150 ease-out active:scale-[0.97] text-[18px] font-semibold text-[var(--bg)] shadow-[var(--elev-3)] [touch-action:manipulation] min-[480px]:flex-1"
      >
        <Mic size={20} aria-hidden="true" />
        Dictar cotización
      </Link>
      <Link
        href="/app/escribir"
        className="flex h-[52px] w-full shrink-0 items-center justify-center gap-2 rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-primary)_30%,transparent)] bg-[var(--surface)] px-4 text-[16px] font-semibold text-[var(--text-primary)] [touch-action:manipulation] min-[480px]:w-auto"
      >
        <PenLine size={18} aria-hidden="true" />
        Escribir
      </Link>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--text-primary)] [font-family:var(--font-body)]">
      <header className="flex items-center justify-between px-5 pt-6">
        <div className="min-w-0">
          <p className="text-[16px] text-[var(--text-secondary)]">{saludo()}&nbsp;· hoy&nbsp;en</p>
          <h1 className="truncate text-[22px] font-bold uppercase [font-family:var(--font-display)]">{session.negocio || 'tu negocio'}</h1>
        </div>
        <Link
          href={esPago ? '/app/negocio' : '/paywall'}
          className="flex min-h-11 shrink-0 items-center rounded-full bg-[var(--surface-2)] px-3 text-[12px] font-bold uppercase tracking-[0.05em] text-[var(--text-primary)]"
        >
          {esPago ? `Plan ${session.plan}` : `Gratis · quedan ${restantes}`}
        </Link>
      </header>

      {/* Móvil: una columna. Tablet (768 px y más): dos columnas, resumen a la izquierda y pendientes a la derecha.
          Desde 1024 px vuelve a la columna única de siempre. */}
      <main className="flex-1 px-5 pb-[calc(var(--barra-inferior,0px)+16px)] pt-4 md:grid md:grid-cols-2 md:items-start md:gap-x-8 lg:block">
        <div className="md:flex md:min-w-0 md:flex-col lg:block">
        {error ? (
          <MensajeError texto="No pudimos leer tus cotizaciones en este dispositivo." onReintentar={cargar} />
        ) : cotizaciones === null ? (
          <Skeleton filas={3} alto={96} />
        ) : cotizaciones.length === 0 ? (
          <div className="bg-[var(--surface)] p-5 text-center" style={cutCorner}>
            <Ilustracion tipo={tipoDeOficio(session.oficio)} className="mx-auto mb-2 w-[200px]" />
            <p className="text-[18px] font-bold uppercase [font-family:var(--font-display)]">Tu primera cotización está a un dictado</p>
            <p className="mt-2 text-[16px] text-[var(--text-secondary)]">Aquí verás lo que te deben, lo aceptado y a quién darle seguimiento.</p>
          </div>
        ) : (
          <>
            <Entrada i={0} className="sombra-corte">
            <section aria-label={heroEsEspera ? 'Esperando respuesta' : 'Por cobrar'} className="bg-[var(--accent)] p-5 text-[var(--on-accent)]" style={cutCorner}>
              <p className="text-[12px] font-bold uppercase tracking-[0.06em]">{heroEsEspera ? 'Esperando respuesta' : 'Por cobrar'}</p>
              <p className="cifra-heroe mt-2">
                {dinero(redondear(heroEsEspera ? enEsperaAnimado : porCobrarAnimado, ajustes.moneda))}
              </p>
              <p className="mt-2 text-[16px] font-semibold">{heroEsEspera ? textoEspera : textoPorCobrar}</p>
            </section>
            </Entrada>

            <Entrada i={1} className="tarjeta mt-3 grid grid-cols-2 divide-x divide-[color-mix(in_oklab,var(--text-primary)_14%,transparent)]" style={cutCorner}>
              <section aria-label="Cotizado este mes" className="p-4">
                <p className="min-h-[2.3em] text-[12px] font-bold uppercase leading-tight tracking-[0.06em] text-[var(--text-secondary)]">Cotizado este mes</p>
                <p className="mt-1 text-[22px] font-bold cifra [font-family:var(--font-display)]">{dinero(redondear(cotizadoAnimado, ajustes.moneda))}</p>
                <p className="mt-0.5 text-[16px] text-[var(--text-secondary)]">{resumen.nCotizadas} {resumen.nCotizadas === 1 ? 'cotización' : 'cotizaciones'}</p>
              </section>
              <section aria-label={heroEsEspera ? 'Por cobrar' : 'Esperando respuesta'} className="p-4">
                <p className="min-h-[2.3em] text-[12px] font-bold uppercase leading-tight tracking-[0.06em] text-[var(--text-secondary)]">{heroEsEspera ? 'Por cobrar' : 'Esperando respuesta'}</p>
                <p className="cifra mt-1 text-[22px] font-bold [font-family:var(--font-display)]">{dinero(redondear(heroEsEspera ? porCobrarAnimado : enEsperaAnimado, ajustes.moneda))}</p>
                <p className="mt-0.5 text-[16px] text-[var(--text-secondary)]">{heroEsEspera ? textoPorCobrarCorto : textoEsperaCorto}</p>
              </section>
            </Entrada>
            {enMoneda.some((c) => c.ejemplo) && (
              <p data-captura="oculto" className="mt-2 text-[16px] text-[var(--text-secondary)]">Las cifras incluyen una cotización de ejemplo. Bórrala cuando quieras.</p>
            )}
            {/* Tu mes en la app: lo que ya ganaste usándola. Recordar el valor es lo que hace volver cada día. */}
            <Entrada i={1} className="mt-4">
              <section aria-labelledby="mes-titulo" className="tarjeta p-4" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
                <h2 id="mes-titulo" className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <TrendingUp size={14} aria-hidden="true" className="text-[var(--accent-text)]" />
                  Tu mes en {NOMBRE_APP}
                </h2>
                {logros.nCobradas > 0 ? (
                  <p className="mt-2 text-[18px] font-semibold leading-snug">
                    Cobraste <span className="cifra text-[22px] font-bold [font-family:var(--font-display)]">{dinero(logros.cobrado)}</span>{' '}
                    en {logros.nCobradas} {logros.nCobradas === 1 ? 'trabajo' : 'trabajos'}.
                  </p>
                ) : logros.nAceptadas > 0 ? (
                  <p className="mt-2 text-[18px] font-semibold leading-snug">
                    Te aceptaron {logros.nAceptadas} de {logros.nCreadas} {logros.nCreadas === 1 ? 'cotización' : 'cotizaciones'}. Márcalas como cobradas cuando te paguen.
                  </p>
                ) : (
                  <p className="mt-2 text-[16px] leading-snug text-[var(--text-secondary)]">
                    Cuando un cliente acepte o te pague, márcalo en la cotización y aquí verás lo que vas ganando este mes.
                  </p>
                )}
                {logros.nCreadas > 0 && (
                  <p className="mt-1 text-[16px] text-[var(--text-secondary)]">
                    {logros.nCreadas} {logros.nCreadas === 1 ? 'cotización creada' : 'cotizaciones creadas'} · {logros.tasaAceptacion}% aceptadas
                  </p>
                )}
              </section>
            </Entrada>
          </>
        )}
        </div>
        <div className="md:flex md:min-w-0 md:flex-col lg:block">
        {cotizaciones && cotizaciones.length > 0 && !error && (
          <>
            <section aria-labelledby="seguir-titulo" className="mt-8 md:mt-0 lg:mt-8">
              <h2 id="seguir-titulo" className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                Para seguir hoy {seguir.length > 0 && `(${seguir.length})`}
              </h2>
              {seguir.length === 0 ? (
                <p className="mt-3 bg-[var(--surface-2)] p-4 text-[16px] text-[var(--text-secondary)]" style={cutCorner}>
                  Todo al día: ninguna cotización enviada lleva {SEGUIMIENTO_DIAS} días o más sin respuesta.
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {seguir.map(({ cotizacion: c, dias }, i) => (
                    <EntradaItem key={c.id} i={i + 2}>
                      <Link
                        href={`/app/cotizacion/${c.id}#seguimiento`}
                        prefetch={false}
                        className="flex min-h-16 items-center gap-3 bg-[var(--surface)] p-4 transition-[scale,filter] duration-150 active:scale-[0.985] active:brightness-95 [touch-action:manipulation]"
                        style={{ borderLeft: '3px solid color-mix(in oklab, var(--text-primary) 28%, transparent)', ...cutCorner }}
                      >
                        <Avatar nombre={c.clienteNombre} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[16px] font-semibold">{c.clienteNombre}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[16px] text-[var(--text-secondary)]">
                            {c.numero} · sin respuesta hace {dias} {dias === 1 ? 'día' : 'días'}
                            {c.ejemplo && <span data-captura="oculto" className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[12px] font-bold uppercase tracking-[0.05em] text-[var(--text-secondary)]">Ejemplo</span>}
                          </p>
                        </div>
                        <span className="shrink-0 text-[16px] font-semibold tabular-nums">{formatearMoneda(c.total, { moneda: c.moneda, locale: ajustes.locale })}</span>
                        <ChevronRight size={16} className="shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
                      </Link>
                    </EntradaItem>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {cotizaciones && cotizaciones.length > 0 && !error && (
          <section aria-labelledby="recientes-titulo" className="mt-8">
            <h2 id="recientes-titulo" className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Cotizaciones recientes
            </h2>
            <ul className="mt-3 flex flex-col gap-3">
              {recientes.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/app/cotizacion/${c.id}`}
                    prefetch={false}
                    className="flex min-h-16 items-center gap-3 bg-[var(--surface)] p-4 transition-[scale,filter] duration-150 active:scale-[0.985] [touch-action:manipulation]"
                    style={{ borderLeft: '3px solid color-mix(in oklab, var(--text-primary) 28%, transparent)', ...cutCorner }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-semibold">{c.clienteNombre}</p>
                      <p className="mt-0.5 text-[16px] text-[var(--text-secondary)]">
                        {c.numero} · {ESTADO_TEXTO[c.estado]}
                      </p>
                    </div>
                    <span className="shrink-0 text-[16px] font-semibold tabular-nums">{dinero(c.total)}</span>
                    <ChevronRight size={16} className="shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {cotizaciones && cotizaciones.length > 0 && !error && (
          <Entrada i={4} className="mt-6"><section aria-label="Atajos" className="grid grid-cols-2 gap-3">
            {[
              { href: '/app/precios', n: conteos.precios, t: 'Precios' },
              { href: '/app/clientes', n: conteos.clientes, t: 'Clientes' },
            ].map((a) => (
              <Link key={a.href} href={a.href} className="flex h-[52px] items-center justify-between rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-primary)_22%,transparent)] px-4 text-[16px] font-semibold [touch-action:manipulation]">
                {a.t}
                <span className="flex items-center gap-1 text-[var(--text-secondary)]">
                  <span className="tabular-nums">{a.n}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </section></Entrada>
        )}

        {!esPago && (
          <p className="mt-4 flex flex-wrap items-center gap-x-1 text-[16px] text-[var(--text-secondary)]">
            {restantes === 1 ? 'Te queda 1 cotización gratis este mes' : `Te quedan ${restantes} cotizaciones gratis este mes`} ·
            <Link href="/paywall" className="inline-flex min-h-11 items-center font-semibold text-[var(--text-primary)] underline underline-offset-4">ver planes</Link>
          </p>
        )}
        </div>
      </main>

      <BottomNav>{barraDictar}</BottomNav>
    </div>
  );
}
