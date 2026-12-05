'use client';

// Detalle de cotización: el documento que recibe el cliente (DocumentoCotizacion,
// idéntico en pantalla y al imprimir), el estado con marca de fecha, el
// seguimiento y las acciones de compartir. "Compartir por WhatsApp" manda el PDF
// (creado en el teléfono, lib/pdfCotizacion.ts) con el menú de compartir del sistema;
// si el navegador no puede compartir archivos, lo descarga y abre WhatsApp con el resumen.
// La persona elige el chat y lo envía ella misma; la plantilla no envía nada por su cuenta.

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { CheckCircle2, ChevronLeft, Download, MessageCircle, Printer, Share2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { getDemoSession, type DemoSession } from '@/lib/demoSession';
import { actualizarEstadoCotizacion, asignarClienteCotizacion, CLIENTE_POR_DEFINIR, eliminarCotizacion, restaurarCotizacion, getCliente, getCotizacion, registrarSeguimiento, type Cotizacion } from '@/lib/appData';
import { correoDeNegocio, enlaceWhatsApp, formatearMoneda } from '@/lib/plantilla';
import { mensajeSeguimiento, TONOS, type TonoSeguimiento } from '@/lib/seguimiento';
import { useAjustes } from '@/lib/useAjustes';
import { registrarEvento } from '@/lib/analitica';
import { DocumentoCotizacion } from '@/components/app/DocumentoCotizacion';
import { haptico } from '@/lib/sensacion';
import { RESORTE } from '@/lib/movimiento';
import { Celebracion, Entrada, MensajeError, Skeleton } from '@/components/app/Ui';
import { TarjetaParaCompartir } from '@/components/app/TarjetaParaCompartir';
import { crearPdfCotizacion, nombreArchivoPdf } from '@/lib/pdfCotizacion';

const cutCorner = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 18px 100%, 0 calc(100% - 18px))' } as const;

const ESTADOS: Array<{ value: Cotizacion['estado']; label: string }> = [
  { value: 'enviada', label: 'Enviada' },
  { value: 'aceptada', label: 'Aceptada' },
  { value: 'cobrada', label: 'Cobrada' },
];

export default function DetalleCotizacion() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const reduce = useReducedMotion();
  const ajustes = useAjustes();
  const [session, setSession] = useState<DemoSession | null>(null);
  const [cotizacion, setCotizacion] = useState<Cotizacion | null | undefined>(undefined);
  const [telefonoCliente, setTelefonoCliente] = useState<string | undefined>(undefined);
  const [avisoEstado, setAvisoEstado] = useState('');
  const [celebrando, setCelebrando] = useState(false);
  const [borrada, setBorrada] = useState<Cotizacion | null>(null);
  const [tono, setTono] = useState<TonoSeguimiento>('cordial');
  const [textoSeguimiento, setTextoSeguimiento] = useState<string | null>(null);
  const [nombreCliente, setNombreCliente] = useState('');
  // El PDF se prepara apenas la cotización está lista: así "Compartir" abre el menú al instante
  // (iPhone solo deja compartir si se llama justo al tocar, sin esperas de por medio).
  const [pdf, setPdf] = useState<File | null>(null);
  const [preparandoPdf, setPreparandoPdf] = useState(false);
  const [avisoCompartir, setAvisoCompartir] = useState('');

  useEffect(() => {
    const s = getDemoSession();
    if (!s?.onboardingCompleto) {
      router.replace(s?.email ? '/onboarding' : '/registro');
      return;
    }
    const t = window.setTimeout(() => {
      setSession(s);
      const c = getCotizacion(params.id);
      setCotizacion(c);
      if (c?.clienteId) setTelefonoCliente(getCliente(c.clienteId)?.telefono);
    }, 0);
    return () => window.clearTimeout(t);
  }, [router, params.id]);

  useEffect(() => {
    if (!cotizacion || !session || cotizacion.clienteNombre === CLIENTE_POR_DEFINIR) {
      setPdf(null);
      return;
    }
    let vigente = true;
    const negocioPdf = session.negocio || 'tu negocio';
    crearPdfCotizacion({
      cotizacion,
      negocio: negocioPdf,
      oficio: session.oficio,
      correo: correoDeNegocio(ajustes),
      clienteTelefono: telefonoCliente,
      ajustes,
    })
      .then((blob) => {
        if (vigente) setPdf(new File([blob], nombreArchivoPdf(cotizacion.numero, negocioPdf), { type: 'application/pdf' }));
      })
      .catch(() => {
        if (vigente) setPdf(null);
      });
    return () => {
      vigente = false;
    };
  }, [cotizacion, session, ajustes, telefonoCliente]);

  useEffect(() => {
    if (cotizacion && window.location.hash === '#seguimiento') {
      document.getElementById('seguimiento')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }, [cotizacion, reduce]);

  if (cotizacion === undefined || !session) {
    return (
      <main className="min-h-dvh bg-[var(--bg)] px-5 py-6">
        <Skeleton filas={2} alto={200} />
      </main>
    );
  }

  if (borrada) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[var(--bg)] px-5 text-center text-[var(--text-primary)] [font-family:var(--font-body)]">
        <h1 className="text-[22px] font-bold uppercase [font-family:var(--font-display)]">Cotización borrada</h1>
        <p className="max-w-[32ch] text-[16px] text-[var(--text-secondary)]">{borrada.numero} · {borrada.clienteNombre}. Puedes recuperarla ahora.</p>
        <div className="mt-4 flex w-full max-w-[320px] flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              restaurarCotizacion(borrada);
              setBorrada(null);
            }}
            className="flex h-14 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)]"
          >
            Deshacer
          </button>
          <button type="button" onClick={() => router.push('/app')} className="flex h-12 items-center justify-center text-[16px] font-semibold text-[var(--accent-text)]">
            Volver a Hoy
          </button>
        </div>
      </main>
    );
  }

  if (cotizacion === null) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-2 bg-[var(--bg)] px-5 text-center text-[var(--text-primary)] [font-family:var(--font-body)]">
        <MensajeError texto="No encontramos esa cotización en este dispositivo." />
        <a href="/app" className="flex h-11 items-center text-[16px] font-semibold text-[var(--accent-text)]">Volver a Hoy</a>
      </main>
    );
  }

  const negocio = session.negocio || 'tu negocio';
  // Una cotización creada en el onboarding no tiene nombre de cliente hasta que la persona lo pone:
  // mientras tanto no se comparte ni se imprime, porque el mensaje saldría con el texto de marcador.
  const porDefinir = cotizacion.clienteNombre === CLIENTE_POR_DEFINIR;
  const dinero =(v: number) => formatearMoneda(v, { moneda: cotizacion.moneda, locale: ajustes.locale });
  const fechaCorta = (iso: string) => new Date(iso).toLocaleDateString(ajustes.locale, { day: 'numeric', month: 'short' });
  const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString(ajustes.locale, { day: 'numeric', month: 'long', year: 'numeric' });

  const lineasItems = cotizacion.items.map((it) => `• ${it.cantidad} × ${it.nombre}: ${dinero(it.cantidad * it.precio)}`).join('\n');
  const lineasTotales = [
    cotizacion.impuestoTasa > 0 ? `Subtotal: ${dinero(cotizacion.subtotal)}` : null,
    cotizacion.impuestoTasa > 0 ? `${cotizacion.impuestoNombre} (${cotizacion.impuestoTasa}%): ${dinero(cotizacion.impuesto)}` : null,
    `Total: ${dinero(cotizacion.total)}`,
  ].filter(Boolean).join('\n');
  const mensaje =
    `Hola ${cotizacion.clienteNombre}, te comparto la cotización ${cotizacion.numero} de ${negocio}:\n\n${lineasItems}\n\n${lineasTotales}` +
    `\nVálida hasta el ${fechaLarga(cotizacion.vigenciaISO)}.` +
    (cotizacion.notas ? `\n\n${cotizacion.notas}` : '');

  const mensajeBase = mensajeSeguimiento(tono, {
    cliente: cotizacion.clienteNombre,
    negocio,
    numero: cotizacion.numero,
    total: dinero(cotizacion.total),
    vigenciaTexto: fechaLarga(cotizacion.vigenciaISO),
  });
  const mensajeSeg = textoSeguimiento ?? mensajeBase;

  function cambiarEstado(estado: Cotizacion['estado']) {
    const id = cotizacion?.id;
    if (!id) return;
    const actualizada = actualizarEstadoCotizacion(id, estado);
    if (!actualizada) {
      setAvisoEstado('No pudimos actualizar esta cotización. Vuelve a intentarlo.');
      haptico('error');
      return;
    }
    const eraCobrada = cotizacion?.estado === 'cobrada';
    setCotizacion(actualizada);
    if (estado === 'cobrada' && !eraCobrada) {
      setCelebrando(true);
      haptico('cobrada');
    } else {
      haptico('ok');
    }
    setAvisoEstado(estado === 'cobrada' ? 'Marcada como cobrada. No se registró ningún pago: tú llevas ese control.' : `Cotización marcada como ${estado}.`);
  }

  function ponerCliente() {
    const id = cotizacion?.id;
    if (!id) return;
    const actualizada = asignarClienteCotizacion(id, nombreCliente);
    if (!actualizada) {
      setAvisoEstado('Escribe el nombre del cliente para guardarlo.');
      haptico('error');
      return;
    }
    setCotizacion(actualizada);
    setTelefonoCliente(actualizada.clienteId ? getCliente(actualizada.clienteId)?.telefono : undefined);
    setNombreCliente('');
    haptico('ok');
    setAvisoEstado(`Cliente guardado: ${actualizada.clienteNombre}.`);
  }

  function borrarCotizacion() {
    const id = cotizacion?.id;
    if (!id) return;
    const copia = cotizacion;
    if (!copia || !eliminarCotizacion(id)) return;
    setBorrada(copia);
  }

  // El teléfono se lee del registro local al pulsar y solo viaja en la URL que abre WhatsApp; nunca en un atributo de la página.
  function abrirWhatsApp(mensajeWa: string) {
    const telefono = cotizacion?.clienteId ? getCliente(cotizacion.clienteId)?.telefono : undefined;
    window.open(enlaceWhatsApp(telefono, mensajeWa, ajustes.prefijoTelefono), '_blank', 'noopener,noreferrer');
  }

  function descargarArchivo(archivo: File) {
    const url = URL.createObjectURL(archivo);
    const a = document.createElement('a');
    a.href = url;
    a.download = archivo.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  async function obtenerPdf(): Promise<File | null> {
    if (pdf) return pdf;
    if (!cotizacion || !session) return null;
    setPreparandoPdf(true);
    try {
      const negocioPdf = session.negocio || 'tu negocio';
      const blob = await crearPdfCotizacion({ cotizacion, negocio: negocioPdf, oficio: session.oficio, correo: correoDeNegocio(ajustes), clienteTelefono: telefonoCliente, ajustes });
      const archivo = new File([blob], nombreArchivoPdf(cotizacion.numero, negocioPdf), { type: 'application/pdf' });
      setPdf(archivo);
      return archivo;
    } catch {
      return null;
    } finally {
      setPreparandoPdf(false);
    }
  }

  // Comparte el PDF con el menú del teléfono (WhatsApp aparece ahí). Sin esa opción (computador),
  // descarga el PDF y abre WhatsApp con el resumen para adjuntarlo.
  async function compartirPdf(mensajeWa: string, resumen: string) {
    const archivo = await obtenerPdf();
    if (!archivo) {
      setAvisoCompartir('No pudimos crear el PDF en este teléfono. Envía el resumen en texto o usa Imprimir.');
      haptico('error');
      return;
    }
    if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo], title: archivo.name, text: resumen });
        haptico('ok');
        setAvisoCompartir('PDF listo para tu cliente. Si lo enviaste, ya está en su chat.');
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return; // la persona cerró el menú
      }
    }
    descargarArchivo(archivo);
    abrirWhatsApp(mensajeWa);
    setAvisoCompartir(`Descargamos ${archivo.name}. Adjúntalo en el chat de WhatsApp que se abrió.`);
  }

  function anotarSeguimiento() {
    const id = cotizacion?.id;
    if (!id) return;
    registrarEvento('seguimiento_abierto', { tono });
    const actualizada = registrarSeguimiento(id, tono);
    if (actualizada) setCotizacion(actualizada);
  }

  return (
    <main className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--text-primary)] [font-family:var(--font-body)]">
      <Celebracion visible={celebrando} titulo="Cobrada" detalle={dinero(cotizacion.total)} onFin={() => setCelebrando(false)} />
      <div className="flex h-14 items-center gap-3 px-3 print:hidden">
        <button type="button" aria-label="Volver" onClick={() => router.back()} className="flex size-11 shrink-0 items-center justify-center text-[var(--text-secondary)] [touch-action:manipulation]">
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <h1 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">Así la recibe tu cliente</h1>
        {cotizacion.ejemplo && <span className="rounded-full bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] px-2 py-0.5 text-[12px] font-bold uppercase tracking-[0.05em] text-[var(--accent-text-tinta)]">Ejemplo</span>}
      </div>

      <div className="flex-1 px-5 pb-10 print:p-0">
        <div className="mx-auto w-full max-w-[560px]">
          {porDefinir && (
            <section aria-labelledby="falta-cliente" className="tarjeta mb-4 p-4 print:hidden" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
              <h2 id="falta-cliente" className="text-[18px] font-semibold">Falta el nombre de tu cliente</h2>
              <p className="mt-1 text-[16px] leading-snug text-[var(--text-secondary)]">
                Escribe su nombre para compartir o descargar.
              </p>
              <label htmlFor="nombre-cliente" className="mt-3 block text-[16px] font-medium text-[var(--text-secondary)]">
                Nombre del cliente
              </label>
              <div className="mt-2 flex flex-col gap-2">
                <input
                  id="nombre-cliente"
                  value={nombreCliente}
                  onChange={(e) => setNombreCliente(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && ponerCliente()}
                  placeholder="Ej. Doña Rosa"
                  autoComplete="off"
                  className="h-14 w-full rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]"
                />
                <button
                  type="button"
                  disabled={!nombreCliente.trim()}
                  onClick={ponerCliente}
                  className="flex h-12 items-center justify-center rounded-[var(--radius-button)] border-2 border-[var(--accent)] text-[16px] font-semibold text-[var(--accent-text)] [touch-action:manipulation] disabled:opacity-50"
                >
                  Guardar nombre
                </button>
              </div>
            </section>
          )}
          <Entrada i={0}>
          <DocumentoCotizacion
            cotizacion={cotizacion}
            negocio={negocio}
            oficio={session.oficio}
            correo={correoDeNegocio(ajustes)}
            clienteTelefono={telefonoCliente}
            ajustes={ajustes}
            sello={cotizacion.estado === 'enviada' ? undefined : cotizacion.estado}
          />
          </Entrada>

          <Entrada i={0} className="mt-4 flex flex-col gap-3 print:hidden">
            <button
              type="button"
              disabled={porDefinir || preparandoPdf}
              onClick={() => compartirPdf(mensaje, `Cotización ${cotizacion.numero} de ${negocio} · Total ${dinero(cotizacion.total)}`)}
              className="flex h-14 items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)] shadow-[0_8px_30px_color-mix(in_oklab,var(--accent)_25%,transparent)] [touch-action:manipulation] disabled:opacity-50"
            >
              <Share2 size={18} aria-hidden="true" />
              {preparandoPdf ? 'Preparando el PDF…' : 'Compartir por WhatsApp'}
            </button>
            <p className="-mt-1 text-center text-[16px] leading-snug text-[var(--text-secondary)]">
              Va el PDF con tu marca. En el menú, elige WhatsApp y a tu cliente.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={porDefinir || preparandoPdf}
                onClick={async () => {
                  const archivo = await obtenerPdf();
                  if (archivo) descargarArchivo(archivo);
                  else setAvisoCompartir('No pudimos crear el PDF en este teléfono. Usa Imprimir.');
                }}
                className="flex h-12 items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[color-mix(in_oklab,var(--text-primary)_35%,transparent)] text-[16px] font-semibold [touch-action:manipulation] disabled:opacity-50"
              >
                <Download size={16} aria-hidden="true" />
                Descargar PDF
              </button>
              <button
                type="button"
                disabled={porDefinir}
                onClick={() => window.print()}
                className="flex h-12 items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[color-mix(in_oklab,var(--text-primary)_35%,transparent)] text-[16px] font-semibold [touch-action:manipulation] disabled:opacity-50"
              >
                <Printer size={16} aria-hidden="true" />
                Imprimir
              </button>
            </div>
            <button
              type="button"
              disabled={porDefinir}
              onClick={() => abrirWhatsApp(mensaje)}
              className="flex min-h-11 items-center justify-center gap-2 text-[16px] font-semibold text-[var(--accent-text)] underline underline-offset-4 [touch-action:manipulation] disabled:opacity-50"
            >
              <MessageCircle size={16} aria-hidden="true" />
              Enviar solo el resumen en texto
            </button>
            {avisoCompartir && (
              <p role="status" className="flex items-start gap-2 text-[16px] leading-snug text-[var(--text-secondary)]">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                {avisoCompartir}
              </p>
            )}
            <TarjetaParaCompartir negocio={session.negocio} oficio={session.oficio} logo={ajustes.logo} colorMarca={ajustes.colorMarca} />
            <button type="button" onClick={borrarCotizacion} className="flex h-11 items-center justify-center gap-2 text-[16px] font-medium text-[var(--text-secondary)] underline underline-offset-4 [touch-action:manipulation]">
              Borrar esta cotización
            </button>
          </Entrada>

          <Entrada i={2} className="print:hidden"><section className="tarjeta mt-6 p-4" style={cutCorner} aria-labelledby="estado-title">
            <p id="estado-title" className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">Estado de la cotización</p>
            {/* Línea de tiempo: avanza hasta el estado actual (Enviada → Aceptada → Cobrada). */}
            <div aria-hidden="true" className="mt-4 flex items-center">
              {ESTADOS.map(({ value }, i) => {
                const idx = ESTADOS.findIndex((e) => e.value === cotizacion.estado);
                const hecho = i <= idx;
                return (
                  <div key={value} className="flex flex-1 items-center last:flex-none">
                    <motion.span
                      className="flex size-5 shrink-0 items-center justify-center rounded-full border-2"
                      animate={{ backgroundColor: hecho ? (value === 'cobrada' ? 'var(--success)' : 'var(--accent)') : 'var(--surface)' }}
                      style={{ borderColor: hecho ? (value === 'cobrada' ? 'var(--success)' : 'var(--accent)') : 'color-mix(in oklab, var(--text-tertiary) 45%, transparent)' }}
                      transition={{ duration: reduce ? 0 : 0.25 }}
                    >

                    </motion.span>
                    {i < ESTADOS.length - 1 && (
                      <span className="relative mx-1 h-0.5 flex-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--text-tertiary)_30%,transparent)]">
                        <motion.span
                          className="absolute inset-y-0 left-0 w-full origin-left bg-[var(--accent)]"
                          initial={false}
                          animate={{ scaleX: i < idx ? 1 : 0 }}
                          transition={reduce ? { duration: 0 } : RESORTE.entrada}
                        />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Cambiar estado de la cotización">
              {ESTADOS.map(({ value, label }) => {
                const seleccionado = cotizacion.estado === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={seleccionado}
                    onClick={() => cambiarEstado(value)}
                    className={`flex min-h-12 items-center justify-center rounded-[var(--radius-button)] border px-2 text-[16px] font-semibold [touch-action:manipulation] ${
                      seleccionado && value === 'cobrada'
                        ? 'cy-pop border-[var(--success)] bg-[color-mix(in_oklab,var(--success)_14%,transparent)] text-[var(--success)]'
                        : seleccionado
                        ? 'border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_16%,transparent)] text-[var(--accent-text)]'
                        : 'border-[color-mix(in_oklab,var(--text-primary)_28%,transparent)] bg-[var(--surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[16px] leading-snug text-[var(--text-secondary)]">
              {ESTADOS.filter(({ value }) => cotizacion.fechasEstado[value]).map(({ value, label }) => `${label} el\u00a0${fechaCorta(cotizacion.fechasEstado[value]!).replace(' ', '\u00a0')}`).join(' · ')}
            </p>
            <p className="mt-1 text-[16px] leading-snug text-[var(--text-secondary)]">Actualiza el estado tú: no hay envíos ni pagos automáticos.</p>
            {avisoEstado && (
              <motion.p
                role="status"
                initial={reduce ? undefined : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 22 }}
                className="mt-3 flex items-start gap-2 text-[16px] leading-snug text-[var(--text-secondary)]"
              >
                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                {avisoEstado}
              </motion.p>
            )}
          </section></Entrada>

          <section id="seguimiento" className={`scroll-mt-4 print:hidden ${cotizacion.estado === 'enviada' ? 'tarjeta mt-4 p-4' : 'mt-3 px-1'}`} style={cotizacion.estado === 'enviada' ? { borderLeft: '3px solid var(--accent)', ...cutCorner } : undefined} aria-labelledby="seg-title">
            <p id="seg-title" className={cotizacion.estado === 'enviada' ? 'text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]' : 'sr-only'}>Seguimiento</p>
            {porDefinir ? (
              <p className="text-[16px] leading-snug text-[var(--text-secondary)]">
                Cuando pongas el nombre del cliente, aquí aparece el seguimiento por WhatsApp.
              </p>
            ) : cotizacion.estado === 'enviada' ? (
              <>
                <div className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-3" role="radiogroup" aria-label="Tono del mensaje">
                  {TONOS.map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={tono === id}
                      onClick={() => {
                        setTono(id);
                        setTextoSeguimiento(null);
                      }}
                      className={`flex min-h-12 items-center justify-center rounded-[var(--radius-button)] border px-1 text-[16px] font-semibold [touch-action:manipulation] ${
                        tono === id
                          ? 'border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_16%,transparent)] text-[var(--accent-text)] dark:text-[color-mix(in_oklab,var(--accent-text)_90%,#f2ece4)]'
                          : 'border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <label htmlFor="seg-texto" className="mt-3 block text-[16px] font-medium text-[var(--text-secondary)]">Mensaje (puedes editarlo)</label>
                <textarea
                  id="seg-texto"
                  value={mensajeSeg}
                  onChange={(e) => setTextoSeguimiento(e.target.value)}
                  rows={5}
                  className="mt-2 w-full resize-none rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--bg)] p-3 text-[16px] leading-snug outline-none focus-visible:border-[var(--accent)]"
                />
                <button
                  type="button"
                  disabled={porDefinir}
                  onClick={() => {
                    anotarSeguimiento();
                    abrirWhatsApp(mensajeSeg);
                  }}
                  className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[var(--accent)] text-[16px] font-semibold text-[var(--accent-text)] [touch-action:manipulation] disabled:opacity-50"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  Escribir seguimiento
                </button>
                <p className="mt-2 text-[16px] leading-snug text-[var(--text-secondary)]">Tú envías el mensaje. Aquí solo se registra que abriste WhatsApp.</p>
              </>
            ) : (
              <p className="text-[16px] text-[var(--text-secondary)]">El seguimiento por WhatsApp aparece mientras la cotización esté «Enviada».</p>
            )}
            {(cotizacion.seguimientos?.length ?? 0) > 0 && (
              <ul className="mt-3 flex flex-col gap-1 border-t border-[color-mix(in_oklab,var(--text-tertiary)_25%,transparent)] pt-3 text-[16px] text-[var(--text-secondary)]">
                {[...(cotizacion.seguimientos ?? [])].reverse().map((s, i) => (
                  <li key={i}>
                    WhatsApp abierto el {fechaCorta(s.fechaISO)} · tono {TONOS.find((t) => t.id === s.tono)?.label.toLowerCase()}
                  </li>
                ))}
              </ul>
            )}
          </section>

        </div>
      </div>
    </main>
  );
}
