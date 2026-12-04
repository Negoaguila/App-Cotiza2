'use client';

// Negocio — la marca que ve tu cliente en cada cotización (logo, color, datos,
// términos), tu país/moneda/impuesto, y la vista previa en vivo del documento.
// Guarda en lib/demoSession.ts y lib/appData.ts (locales); quien compre la
// plantilla conecta su backend sin cambiar esta pantalla.

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Check, ChevronDown, Download, ImagePlus, LogOut, Trash2 } from 'lucide-react';
import { getDemoSession, setDemoSession, cerrarSesionLocal, type DemoSession } from '@/lib/demoSession';
import { getAjustes, guardarAjustes } from '@/lib/appData';
import { calcularTotales } from '@/lib/calculos';
import { procesarLogo } from '@/lib/logo';
import { COLORES_MARCA, ETIQUETAS_IDIOMA, IDIOMAS_VOZ, MONEDA_PLANTILLA, PAISES, PLANTILLAS_DOC, URL_GESTION_PLAN, camposDePais, correoDeNegocio, plantillaValida, type Ajustes } from '@/lib/plantilla';
import { BottomNav } from '@/components/app/BottomNav';
import { DocumentoCotizacion } from '@/components/app/DocumentoCotizacion';
import { fijarSensacion, haptico, sensacionActiva } from '@/lib/sensacion';
import { Entrada, Skeleton } from '@/components/app/Ui';

const cutCorner = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 16px 100%, 0 calc(100% - 16px))' } as const;
const campo =
  'mt-2 h-12 w-full rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]';
const etiqueta = 'mt-4 block text-[16px] font-medium text-[var(--text-secondary)]';

function Plegable({ titulo, abierta = false, i = 0, children }: { titulo: string; abierta?: boolean; i?: number; children: React.ReactNode }) {
  return (
    <Entrada i={i}>
    <details open={abierta} className="tarjeta group mt-4" style={cutCorner}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-4 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)] [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown size={18} aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
    </Entrada>
  );
}

const DOCUMENTOS = [
  { href: '/terminos', label: 'Términos y Condiciones' },
  { href: '/privacidad', label: 'Política de Privacidad' },
  { href: '/reembolsos', label: 'Garantía y reembolsos' },
  { href: '/cookies', label: 'Cookies y almacenamiento' },
  { href: '/aviso-ia', label: 'Aviso de IA y dictado' },
];

export default function Negocio() {
  const router = useRouter();
  const archivo = useRef<HTMLInputElement>(null);
  const [session, setSession] = useState<DemoSession | null>(null);
  const [negocio, setNegocio] = useState('');
  const [oficio, setOficio] = useState('');
  const [ajustes, setAjustes] = useState<Ajustes | null>(null);
  const [impuestoTexto, setImpuestoTexto] = useState('');
  const [vigenciaTexto, setVigenciaTexto] = useState('');
  const [guardado, setGuardado] = useState(false);
  const [vibracion, setVibracion] = useState(true);
  const [sucio, setSucio] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setVibracion(sensacionActiva()), 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const s = getDemoSession();
    if (!s?.onboardingCompleto) {
      router.replace(s?.email ? '/onboarding' : '/registro');
      return;
    }
    const t = window.setTimeout(() => {
      const a = getAjustes();
      setSession(s);
      setNegocio(s.negocio || '');
      setOficio(s.oficio || '');
      setAjustes(a);
      setImpuestoTexto(String(a.impuestoTasa));
      setVigenciaTexto(String(a.vigenciaDias));
    }, 0);
    return () => window.clearTimeout(t);
  }, [router]);

  // Avisa antes de salir con cambios sin guardar (cerrar pestaña o tocar otro enlace).
  useEffect(() => {
    if (!sucio) return;
    const antes = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    const clic = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href]');
      const href = a?.getAttribute('href') ?? '';
      if (!a || href.startsWith('#') || a.getAttribute('target') === '_blank') return;
      if (!window.confirm('Tienes cambios sin guardar. ¿Salir sin guardarlos?')) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', antes);
    document.addEventListener('click', clic, true);
    return () => {
      window.removeEventListener('beforeunload', antes);
      document.removeEventListener('click', clic, true);
    };
  }, [sucio]);

  function cambiar<K extends keyof Ajustes>(clave: K, valor: Ajustes[K]) {
    setAjustes((a) => (a ? { ...a, [clave]: valor } : a));
    setSucio(true);
    setGuardado(false);
  }

  function cambiarPais(codigo: string) {
    const base = camposDePais(codigo);
    setAjustes((a) => (a ? { ...a, ...base } : a));
    setImpuestoTexto(String(base.impuestoTasa));
    setSucio(true);
    setGuardado(false);
  }

  async function elegirLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      cambiar('logo', await procesarLogo(f));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar el logo.');
    }
  }

  function guardar() {
    if (!ajustes) return;
    const tasa = Number(impuestoTexto.replace(',', '.'));
    const dias = Number(vigenciaTexto);
    if (!negocio.trim()) return setError('Escribe el nombre de tu negocio.');
    if (impuestoTexto.trim() === '' || !Number.isFinite(tasa) || tasa < 0 || tasa > 100)
      return setError('El impuesto debe ser un número entre 0 y 100. Puedes poner 0 si no cobras impuesto.');
    if (!Number.isInteger(dias) || dias < 1 || dias > 365) return setError('La vigencia debe ser un número de días entre 1 y 365.');
    try {
      setAjustes(guardarAjustes({ ...ajustes, impuestoTasa: tasa, vigenciaDias: dias }));
      setSession(setDemoSession({ negocio: negocio.trim(), oficio: oficio.trim() }));
      setError(null);
      setSucio(false);
      setGuardado(true);
      window.setTimeout(() => setGuardado(false), 2200);
    } catch {
      setError('No pudimos guardar: el almacenamiento de este dispositivo está lleno o bloqueado. Prueba con un logo más liviano.');
    }
  }

  function descargarMisDatos() {
    const datos: Record<string, unknown> = { exportadoEl: new Date().toISOString() };
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k?.startsWith('cotizaya_')) continue;
      const crudo = window.localStorage.getItem(k) ?? '';
      try {
        datos[k] = JSON.parse(crudo);
      } catch {
        datos[k] = crudo;
      }
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mis-datos.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function borrarTodo() {
    if (!window.confirm('Se borrarán tu cuenta y todos tus datos de este dispositivo: precios, clientes y cotizaciones. No se puede deshacer. ¿Continuar?')) return;
    const claves: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k?.startsWith('cotizaya_')) claves.push(k);
    }
    claves.forEach((k) => window.localStorage.removeItem(k));
    router.push('/');
  }

  function cerrarSesion() {
    cerrarSesionLocal();
    router.push('/entrar');
  }

  if (!session || !ajustes) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--bg)] px-5 pt-6">
        <Skeleton filas={4} alto={96} />
      </div>
    );
  }

  const esPago = session.plan !== 'gratis';
  const tasaVista = Math.min(Math.max(Number(impuestoTexto.replace(',', '.')) || 0, 0), 100);
  const items = [
    { nombre: 'Cambio de tomacorriente', cantidad: 2, precio: 25000 },
    { nombre: 'Instalación de breaker', cantidad: 1, precio: 60000 },
  ];
  const t = calcularTotales(items, tasaVista, ajustes.moneda);
  const ahora = new Date();
  const muestra = {
    numero: 'COT-0001',
    clienteNombre: 'Cliente de ejemplo',
    items,
    subtotal: t.subtotal,
    impuestoNombre: ajustes.impuestoNombre,
    impuestoTasa: t.impuestoTasa,
    impuesto: t.impuesto,
    total: t.total,
    moneda: ajustes.moneda,
    notas: 'Incluye materiales básicos.',
    fechaISO: ahora.toISOString(),
    vigenciaISO: new Date(ahora.getTime() + (Number(vigenciaTexto) || 15) * 86_400_000).toISOString(),
  };

  const barraGuardar = (
    <div className="bg-gradient-to-t from-[var(--bg)] from-70% to-transparent px-5 pb-3 pt-6">
      {error && <p role="alert" className="mb-2 text-[16px] leading-snug text-[var(--color-error)]">{error}</p>}
      <button
        type="button"
        onClick={guardar}
        className={`flex h-14 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] text-[16px] font-semibold [touch-action:manipulation] ${
          sucio || error ? 'bg-[var(--accent)] text-[var(--on-accent)]' : 'border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] text-[var(--text-secondary)]'
        }`}
      >
        {guardado ? <><Check size={18} aria-hidden="true" /> Guardado</> : sucio ? 'Guardar cambios' : 'Sin cambios por guardar'}
      </button>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--text-primary)] [font-family:var(--font-body)]">
      <header className="px-5 pt-6">
        <h1 className="text-[22px] font-bold uppercase [font-family:var(--font-display)]">Tu negocio</h1>
      </header>

      <main className="flex-1 px-5 pb-[calc(var(--barra-inferior,0px)+16px)] pt-4">
        <Plegable titulo="Tu marca en la cotización" abierta i={0}>

          <label htmlFor="negocio" className={etiqueta}>Nombre del negocio</label>
          <input id="negocio" value={negocio} onChange={(e) => { setNegocio(e.target.value); setSucio(true); setGuardado(false); }} className={campo} />

          <label htmlFor="oficio" className={etiqueta}>Oficio</label>
          <input id="oficio" value={oficio} onChange={(e) => { setOficio(e.target.value); setSucio(true); setGuardado(false); }} className={campo} />

          <label htmlFor="tel-negocio" className={etiqueta}>Teléfono del negocio (sale en la cotización)</label>
          <input id="tel-negocio" inputMode="tel" value={ajustes.telefonoNegocio} onChange={(e) => cambiar('telefonoNegocio', e.target.value)} className={campo} />

          <label htmlFor="correo-negocio" className={etiqueta}>Correo de contacto (opcional, sale en la cotización)</label>
          <input id="correo-negocio" type="email" inputMode="email" autoComplete="email" placeholder="tu correo de contacto" value={ajustes.correoNegocio ?? ''} onChange={(e) => cambiar('correoNegocio', e.target.value)} className={campo} />
          <p className="mt-1.5 text-[16px] leading-snug text-[var(--text-tertiary)]">Déjalo vacío si no quieres mostrar ninguno. Tu correo de inicio de sesión no sale en la cotización.</p>

          <p className={etiqueta}>Logo</p>
          <div className="mt-2 flex items-center gap-3">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-card)] bg-white">
              {ajustes.logo ? (
                <img src={ajustes.logo} alt="Logo actual" className="max-h-full max-w-full object-contain" />
              ) : (
                <ImagePlus size={22} className="text-[var(--text-tertiary)]" aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-1 flex-wrap gap-2">
              <input ref={archivo} type="file" accept="image/png,image/jpeg,image/webp" onChange={elegirLogo} className="sr-only" aria-label="Cargar logo" tabIndex={-1} />
              <button type="button" onClick={() => archivo.current?.click()} className="flex h-12 items-center rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] px-4 text-[16px] font-medium">
                {ajustes.logo ? 'Cambiar logo' : 'Cargar logo'}
              </button>
              {ajustes.logo && (
                <button type="button" aria-label="Quitar logo" onClick={() => cambiar('logo', undefined)} className="flex size-12 items-center justify-center text-[var(--text-tertiary)]">
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <p className="mt-1.5 text-[16px] text-[var(--text-tertiary)]">Se guarda solo en este dispositivo.</p>

          <p className={etiqueta}>Color de tu cotización</p>
          <div role="radiogroup" aria-label="Color de tu cotización" className="mt-2 grid grid-cols-6 gap-1.5">
            {COLORES_MARCA.map((c) => (
              <button
                key={c.hex}
                type="button"
                role="radio"
                aria-checked={ajustes.colorMarca === c.hex}
                aria-label={c.nombre}
                onClick={() => cambiar('colorMarca', c.hex)}
                className="flex aspect-square min-h-11 items-center justify-center rounded-full border-2 [touch-action:manipulation]"
                style={{ borderColor: ajustes.colorMarca === c.hex ? 'var(--text-primary)' : 'transparent' }}
              >
                <span className="flex size-8 items-center justify-center rounded-full" style={{ background: c.hex }}>
                  {ajustes.colorMarca === c.hex && <Check size={16} color="#fff" aria-hidden="true" />}
                </span>
              </button>
            ))}
          </div>

          <p className={etiqueta}>Estilo del documento</p>
          <div role="radiogroup" aria-label="Estilo del documento" className="mt-2 grid grid-cols-3 gap-2">
            {PLANTILLAS_DOC.map((p) => {
              const activo = plantillaValida(ajustes.plantillaDoc) === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={activo}
                  onClick={() => { cambiar('plantillaDoc', p.id); haptico('toque'); }}
                  className={`flex min-h-11 flex-col items-center gap-1.5 rounded-[var(--radius-button)] border-2 px-1 pb-2 pt-2.5 text-[16px] font-semibold transition-colors [touch-action:manipulation] ${
                    activo ? 'border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_10%,transparent)] text-[var(--accent-text)]' : 'border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)]'
                  }`}
                >
                  <svg viewBox="0 0 48 62" width="40" height="52" aria-hidden="true" className="rounded-[3px] bg-white shadow-[var(--elev-1)]">
                    {p.id === 'clasica' && <rect width="48" height="5" fill={ajustes.colorMarca} />}
                    {p.id === 'taller' && <rect width="48" height="14" fill={ajustes.colorMarca} />}
                    <rect x="6" y={p.id === 'taller' ? 20 : 12} width="20" height="3" rx="1" fill="#cfc8bd" />
                    {[0, 1, 2].map((n) => (
                      <rect key={n} x="6" y={(p.id === 'taller' ? 28 : 22) + n * 6} width="36" height="3" rx="1" fill={p.id === 'taller' && n === 1 ? '#e4ded5' : '#ece7df'} />
                    ))}
                    {p.id === 'minimal' ? <rect x="6" y="50" width="36" height="2" fill={ajustes.colorMarca} /> : <rect x="6" y="46" width="36" height="8" fill={ajustes.colorMarca} />}
                  </svg>
                  {p.nombre}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[16px] text-[var(--text-tertiary)]">{PLANTILLAS_DOC.find((p) => p.id === plantillaValida(ajustes.plantillaDoc))?.desc}</p>

          <label htmlFor="terminos" className={etiqueta}>Términos cortos</label>
          <textarea id="terminos" rows={3} maxLength={240} value={ajustes.terminos} onChange={(e) => cambiar('terminos', e.target.value)} className={`${campo} h-auto resize-none py-3`} />
        </Plegable>

        <Plegable titulo="País, moneda e impuesto" i={1}>

          <label htmlFor="pais" className={etiqueta}>País</label>
          <select id="pais" value={ajustes.pais} onChange={(e) => cambiarPais(e.target.value)} className={campo}>
            {PAISES.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre} · {MONEDA_PLANTILLA}</option>)}
          </select>
          <p className="mt-1.5 text-[16px] text-[var(--text-tertiary)]">Moneda {ajustes.moneda} · WhatsApp con prefijo +{ajustes.prefijoTelefono}</p>

          <label htmlFor="impuesto" className={etiqueta}>{ajustes.impuestoNombre} (%)</label>
          <input id="impuesto" inputMode="decimal" value={impuestoTexto} onChange={(e) => { setImpuestoTexto(e.target.value); setSucio(true); setGuardado(false); }} className={campo} />
          <p className="mt-1.5 text-[16px] leading-snug text-[var(--text-tertiary)]">Tasa simple sugerida para tu país; confírmala con tu contador. Pon 0 si no cobras impuesto. Es una cotización, no una factura.</p>

          <label htmlFor="vigencia" className={etiqueta}>Vigencia de la cotización (días)</label>
          <input id="vigencia" inputMode="numeric" value={vigenciaTexto} onChange={(e) => { setVigenciaTexto(e.target.value); setSucio(true); setGuardado(false); }} className={campo} />

          <label htmlFor="idioma-voz" className={etiqueta}>Idioma del dictado</label>
          <select id="idioma-voz" value={ajustes.idiomaVoz} onChange={(e) => cambiar('idiomaVoz', e.target.value)} className={campo}>
            {IDIOMAS_VOZ.map((i) => <option key={i} value={i}>{ETIQUETAS_IDIOMA[i] ?? i}</option>)}
          </select>

          <div className="mt-5 flex min-h-12 items-center justify-between gap-4">
            <div>
              <p id="vibracion-t" className="text-[16px] font-semibold">Vibración al tocar</p>
              <p className="text-[16px] leading-snug text-[var(--text-tertiary)]">Una vibración corta al confirmar, cobrar o cuando algo falla. Algunos celulares no la tienen.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={vibracion}
              aria-labelledby="vibracion-t"
              onClick={() => {
                const nuevo = !vibracion;
                setVibracion(nuevo);
                fijarSensacion(nuevo);
                if (nuevo) haptico('ok');
              }}
              className="relative flex h-11 w-14 shrink-0 items-center justify-center [touch-action:manipulation]"
            >
              {/* Área táctil de 44 px; la pista visible mide 32 px. */}
              <span aria-hidden="true" className={`relative block h-8 w-14 rounded-full transition-colors duration-200 ${vibracion ? 'bg-[var(--accent)]' : 'bg-[color-mix(in_oklab,var(--text-tertiary)_40%,transparent)]'}`}>
                <span className={`absolute top-1 size-6 rounded-full bg-[var(--surface)] shadow-[var(--elev-1)] transition-[left] duration-200 ${vibracion ? 'left-7' : 'left-1'}`} />
              </span>
            </button>
          </div>
        </Plegable>

        <section className="mt-8" aria-labelledby="vista-titulo">
          <p id="vista-titulo" className="mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-text)]">Así se verá tu cotización</p>
          <DocumentoCotizacion cotizacion={muestra} negocio={negocio.trim() || 'Tu negocio'} oficio={oficio.trim()} correo={correoDeNegocio(ajustes)} ajustes={ajustes} />
        </section>

        <Plegable titulo="Mis datos y privacidad" i={2}>
          {session.consentimiento && (
            <p className="mt-1 text-[16px] leading-snug text-[var(--text-secondary)]">
              Aceptaste los Términos y autorizaste el tratamiento de tus datos (versión {session.consentimiento.version}) el{' '}
              {new Date(session.consentimiento.fechaISO).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}.
            </p>
          )}
          <p className="mt-3 text-[16px] leading-snug text-[var(--text-secondary)]">
            Tus datos son tuyos: descárgalos o bórralos cuando quieras. Para ejercer tus derechos de consulta, rectificación o supresión también puedes escribirnos (ver Política de Privacidad).
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <button type="button" onClick={descargarMisDatos} className="flex h-12 items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[color-mix(in_oklab,var(--text-primary)_35%,transparent)] text-[16px] font-semibold [touch-action:manipulation]">
              <Download size={16} aria-hidden="true" /> Descargar mis datos
            </button>
            <button type="button" onClick={borrarTodo} className="flex h-12 items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[var(--color-error)] text-[16px] font-semibold text-[var(--color-error)] [touch-action:manipulation]">
              <Trash2 size={16} aria-hidden="true" /> Borrar mi cuenta y mis datos
            </button>
          </div>
          <ul className="mt-3 flex flex-col">
            {DOCUMENTOS.map((d) => (
              <li key={d.href}>
                <Link href={d.href} className="flex min-h-11 items-center text-[16px] font-medium text-[var(--accent-text)]">{d.label}</Link>
              </li>
            ))}
          </ul>
        </Plegable>

        <div className="mt-8 flex items-center justify-between bg-[var(--surface-2)] p-4" style={cutCorner}>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">Tu plan</p>
            <p className="mt-1 text-[16px] font-semibold">{esPago ? `Plan ${session.plan}` : 'Plan gratis'}</p>
          </div>
          {!esPago && <a href="/paywall" className="flex min-h-11 items-center text-[16px] font-semibold text-[var(--accent-text-tinta)]">Ver planes</a>}
          {esPago && URL_GESTION_PLAN && <a href={URL_GESTION_PLAN} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center text-[16px] font-semibold text-[var(--accent-text)]">Administrar mi plan</a>}
        </div>

        <button type="button" onClick={cerrarSesion} className="mt-6 flex h-12 items-center gap-2 text-[16px] font-medium text-[var(--text-secondary)] [touch-action:manipulation]">
          <LogOut size={16} aria-hidden="true" /> Cerrar sesión
        </button>
      </main>

      <BottomNav>{barraGuardar}</BottomNav>
    </div>
  );
}
