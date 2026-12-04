'use client';

// Historial por cliente: todas las cotizaciones que
// se le han hecho a un cliente, con acceso directo a compartir cada una.

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleDollarSign, Pencil, Phone, type LucideIcon } from 'lucide-react';
import { getDemoSession } from '@/lib/demoSession';
import { formatearMoneda } from '@/lib/plantilla';
import { totalesCliente } from '@/lib/panel';
import { Avatar, Entrada, Skeleton } from '@/components/app/Ui';
import { useAjustes } from '@/lib/useAjustes';
import { actualizarCliente, getCliente, getCotizacionesPorCliente, type Cliente, type Cotizacion } from '@/lib/appData';

const cutCorner = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))' } as const;

const ESTADO_LABEL: Record<Cotizacion['estado'], string> = {
  enviada: 'Enviada',
  aceptada: 'Aceptada',
  cobrada: 'Cobrada',
};

// Un solo juego de iconos (lucide) en toda la app: nada de glifos de texto como icono.
const ESTADO_ICONO: Record<Cotizacion['estado'], LucideIcon> = {
  enviada: ArrowUpRight,
  aceptada: Check,
  cobrada: CircleDollarSign,
};

function IconoEstado({ estado }: { estado: Cotizacion['estado'] }) {
  const Icono = ESTADO_ICONO[estado];
  return <Icono size={12} strokeWidth={2.5} aria-hidden="true" className="mr-0.5 inline-block align-[-1px]" />;
}

export default function HistorialCliente() {
  const router = useRouter();
  const ajustes = useAjustes();
  const params = useParams<{ id: string }>();
  const [cliente, setCliente] = useState<Cliente | null | undefined>(undefined);
  const [cotizaciones, setCotizaciones] = useState<Cotizacion[]>([]);
  const [editando, setEditando] = useState(false);
  const [editNombre, setEditNombre] = useState('');
  const [editTel, setEditTel] = useState('');
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);

  useEffect(() => {
    const s = getDemoSession();
    if (!s?.onboardingCompleto) {
      router.replace(s?.email ? '/onboarding' : '/registro');
      return;
    }
    setCliente(getCliente(params.id));
    setCotizaciones(getCotizacionesPorCliente(params.id));
  }, [router, params.id]);

  function guardarEdicion() {
    if (!cliente) return;
    if (!editNombre.trim()) {
      setErrorEdicion('El nombre no puede quedar vacío.');
      return;
    }
    try {
      actualizarCliente(cliente.id, { nombre: editNombre.trim(), telefono: editTel.trim() || undefined });
      setCliente({ ...cliente, nombre: editNombre.trim(), telefono: editTel.trim() || undefined });
      setEditando(false);
    } catch {
      setErrorEdicion('No pudimos guardar: el almacenamiento de este dispositivo está lleno o bloqueado.');
    }
  }

  if (cliente === undefined) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-5 pt-20">
        <Skeleton filas={3} alto={80} />
      </div>
    );
  }
  const totales = totalesCliente(cotizaciones.filter((c) => c.moneda === ajustes.moneda));
  const dinero = (v: number) => formatearMoneda(v, ajustes);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--text-primary)] [font-family:var(--font-body)]">
      <div className="flex h-14 items-center gap-3 px-3">
        <button
          type="button"
          aria-label="Volver a clientes"
          onClick={() => router.push('/app/clientes')}
          className="flex size-11 items-center justify-center text-[var(--text-secondary)] [touch-action:manipulation]"
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
      </div>

      {cliente === null ? (
        <p className="px-5 text-[16px] text-[var(--text-secondary)]">No encontramos ese cliente.</p>
      ) : (
        <main className="flex-1 px-5 pb-8">
          <div className="flex items-center gap-3">
            <Avatar nombre={cliente.nombre} size={56} />
            <h1 className="min-w-0 break-words text-[28px] font-bold uppercase leading-none [font-family:var(--font-display)]">{cliente.nombre}</h1>
          </div>
          {editando ? (
            <div className="mt-3 flex flex-col gap-3 bg-[var(--surface-2)] p-4" style={cutCorner}>
              <input aria-label="Nombre del cliente" value={editNombre} onChange={(e) => setEditNombre(e.target.value)} className="h-12 rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]" />
              <input aria-label="Teléfono" inputMode="tel" value={editTel} onChange={(e) => setEditTel(e.target.value)} placeholder="Teléfono (opcional)" className="h-12 rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]" />
              {errorEdicion && <p role="alert" className="text-[16px] text-[var(--color-error)]">{errorEdicion}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={guardarEdicion} className="flex h-14 flex-1 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)]">Guardar</button>
                <button type="button" onClick={() => setEditando(false)} className="flex h-12 items-center justify-center rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] px-4 text-[16px]">Cancelar</button>
              </div>
            </div>
          ) : (
            <div className="mt-1 flex items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-[16px] text-[var(--text-secondary)]">
                <Phone size={13} aria-hidden="true" /> {cliente.telefono || 'Sin teléfono'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditNombre(cliente.nombre);
                  setEditTel(cliente.telefono ?? '');
                  setErrorEdicion(null);
                  setEditando(true);
                }}
                className="flex min-h-11 items-center gap-1.5 px-2 text-[16px] font-semibold text-[var(--accent-text)] [touch-action:manipulation]"
              >
                <Pencil size={14} aria-hidden="true" /> Editar datos
              </button>
            </div>
          )}

          <Entrada i={1} className="mt-6 grid grid-cols-3 gap-2"><div className="contents" aria-label="Resumen del cliente">
            {[
              ['Cotizado', totales.cotizado],
              ['Por cobrar', totales.porCobrar],
              ['Cobrado', totales.cobrado],
            ].map(([label, valor]) => (
              <div key={label as string} className="bg-[var(--surface)] p-3" style={cutCorner}>
                <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">{label}</p>
                <p className={`cifra mt-1 text-[16px] font-bold [font-family:var(--font-display)] ${label === 'Cobrado' ? 'text-[var(--success)]' : ''}`}>{dinero(valor as number)}</p>
              </div>
            ))}
          </div></Entrada>

          <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Historial de cotizaciones
          </p>

          {cotizaciones.length === 0 ? (
            <p className="mt-4 text-[16px] text-[var(--text-secondary)]">
              Todavía no le has dictado ninguna cotización a {cliente.nombre}.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {cotizaciones.map((c) => (
                <li key={c.id} style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }} className="bg-[var(--surface)]">
                  <Link href={`/app/cotizacion/${c.id}`} prefetch={false} className="flex items-center justify-between p-4 [touch-action:manipulation]">
                    <div>
                      <p className="text-[16px] font-medium">{c.numero} · {c.items[0]?.nombre ?? 'Cotización'}</p>
                      <p className="mt-0.5 text-[16px] text-[var(--text-secondary)]">
                        {new Date(c.fechaISO).toLocaleDateString(ajustes.locale, { day: 'numeric', month: 'short' })} · <span className={c.estado === 'cobrada' ? 'font-semibold text-[var(--success)]' : ''}><IconoEstado estado={c.estado} /> {ESTADO_LABEL[c.estado]}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-[16px] font-semibold text-[var(--accent-text)]">
                        {formatearMoneda(c.total, { moneda: c.moneda, locale: ajustes.locale })}
                      </span>
                      <ChevronRight size={16} className="text-[var(--text-tertiary)]" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </main>
      )}
    </div>
  );
}
