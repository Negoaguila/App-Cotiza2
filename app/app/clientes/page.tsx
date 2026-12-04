'use client';

// Clientes — con cuánto se le ha cotizado a cada uno y cuánto queda por cobrar.
// Buscar, agregar, borrar con "Deshacer" (las cotizaciones se conservan).

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, Phone, Plus, Search, Trash2 } from 'lucide-react';
import { getDemoSession } from '@/lib/demoSession';
import { agregarCliente, eliminarCliente, getClientes, getCotizaciones, restaurarCliente, type Cliente, type Cotizacion } from '@/lib/appData';
import { normalizar } from '@/lib/parte-de-voz';
import { totalesCliente } from '@/lib/panel';
import { formatearMoneda } from '@/lib/plantilla';
import { useAjustes } from '@/lib/useAjustes';
import { BottomNav } from '@/components/app/BottomNav';
import { AvisoDeshacer, Avatar, EntradaItem, MensajeError, Skeleton, Vacio } from '@/components/app/Ui';

const cutCorner = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))' } as const;
const campo =
  'h-12 w-full rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]';

export default function Clientes() {
  const router = useRouter();
  const ajustes = useAjustes();
  const [cargado, setCargado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cotizaciones, setCotizaciones] = useState<Cotizacion[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarForm, setMostrarForm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [borrado, setBorrado] = useState<{ cliente: Cliente; indice: number } | null>(null);

  useEffect(() => {
    const s = getDemoSession();
    if (!s?.onboardingCompleto) {
      router.replace(s?.email ? '/onboarding' : '/registro');
      return;
    }
    const t = window.setTimeout(() => {
      setClientes(getClientes());
      setCotizaciones(getCotizaciones());
      setCargado(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, [router]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return q ? clientes.filter((c) => normalizar(c.nombre).includes(q)) : clientes;
  }, [clientes, busqueda]);

  function guardar(fn: () => Cliente[]): boolean {
    try {
      setClientes(fn());
      setError(null);
      return true;
    } catch {
      setError('No pudimos guardar el cambio: el almacenamiento de este dispositivo está lleno o bloqueado.');
      return false;
    }
  }

  function confirmarAgregar() {
    if (!nombre.trim()) {
      setHint('Escribe el nombre del cliente.');
      return;
    }
    if (guardar(() => agregarCliente(nombre.trim(), telefono.trim() || undefined))) {
      setNombre('');
      setTelefono('');
      setHint(null);
      setMostrarForm(false);
    }
  }

  const dinero = (v: number) => formatearMoneda(v, ajustes);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--text-primary)] [font-family:var(--font-body)]">
      <header className="flex items-center justify-between px-5 pt-6">
        <h1 className="text-[22px] font-bold uppercase [font-family:var(--font-display)]">Tus clientes</h1>
        <button
          type="button"
          aria-label="Agregar cliente"
          aria-expanded={mostrarForm}
          onClick={() => setMostrarForm((v) => !v)}
          className="flex size-11 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[var(--on-accent)] [touch-action:manipulation]"
        >
          <Plus size={22} aria-hidden="true" />
        </button>
      </header>

      <main className="flex-1 px-5 pb-[calc(var(--barra-inferior,0px)+16px)] pt-4">
        {!cargado ? (
          <Skeleton filas={4} alto={72} />
        ) : (
          <>
            {error && <MensajeError texto={error} />}
            {mostrarForm && (
              <div className="mb-4 flex flex-col gap-3 bg-[var(--surface-2)] p-4" style={cutCorner}>
                <input aria-label="Nombre del cliente" autoFocus value={nombre} onChange={(e) => { setNombre(e.target.value); setHint(null); }} placeholder="Ej. Don Carlos" className={campo} />
                <input aria-label="Teléfono" value={telefono} onChange={(e) => setTelefono(e.target.value)} inputMode="tel" placeholder="Teléfono (opcional)" className={campo} />
                {hint && <p role="alert" className="text-[16px] text-[var(--color-error)]">{hint}</p>}
                <button type="button" onClick={confirmarAgregar} className="flex h-14 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)] [touch-action:manipulation]">
                  Agregar cliente
                </button>
              </div>
            )}

            {clientes.length > 0 && (
              <div className="relative mb-4">
                <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" aria-hidden="true" />
                <input type="search" aria-label="Buscar cliente" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar cliente…" className={`${campo} pl-10`} />
              </div>
            )}

            {clientes.length === 0 ? (
              <Vacio
                ilustracion="clientes"
                titulo="Aún no tienes clientes"
                texto="Agrega un cliente aquí o al cotizar. Verás sus cotizaciones y lo pendiente por cobrar."
                accion={
                  <button type="button" onClick={() => setMostrarForm(true)} className="flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)]">
                    Agregar mi primer cliente
                  </button>
                }
              />
            ) : visibles.length === 0 ? (
              <Vacio ilustracion="busqueda" titulo="Sin resultados" texto={`No hay clientes que coincidan con «${busqueda}».`} />
            ) : (
              <ul className="flex flex-col gap-3">
                {visibles.map((c, idx) => {
                  const t = totalesCliente(cotizaciones.filter((q) => q.clienteId === c.id && q.moneda === ajustes.moneda));
                  return (
                    <EntradaItem key={c.id} i={idx} className="flex items-center bg-[var(--surface)]" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
                      <Link href={`/app/clientes/${c.id}`} prefetch={false} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pl-3 transition-transform duration-150 active:scale-[0.98] [touch-action:manipulation]">
                        <Avatar nombre={c.nombre} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[16px] font-semibold">{c.nombre}{c.ejemplo && <span className="ml-2 rounded-full bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] px-2 py-0.5 align-middle text-[12px] font-bold uppercase tracking-[0.05em] text-[var(--accent-text-tinta)]">Ejemplo</span>}</p>
                          <p className="mt-0.5 text-[16px] text-[var(--text-secondary)]">
                            {t.n === 0 ? 'Sin cotizaciones' : `${t.n} ${t.n === 1 ? 'cotización' : 'cotizaciones'} · ${dinero(t.cotizado)}`}
                          </p>
                          {t.porCobrar > 0 && <p className="cifra mt-0.5 text-[16px] font-bold text-[var(--accent-text)]">Por cobrar {dinero(t.porCobrar)}</p>}
                          {c.telefono && t.n === 0 && (
                            <p className="mt-0.5 flex items-center gap-1.5 text-[16px] text-[var(--text-secondary)]"><Phone size={12} aria-hidden="true" /> {c.telefono}</p>
                          )}
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        aria-label={`Eliminar ${c.nombre}`}
                        onClick={() => {
                          const indice = clientes.findIndex((x) => x.id === c.id);
                          if (guardar(() => eliminarCliente(c.id))) setBorrado({ cliente: c, indice });
                        }}
                        className="flex size-12 shrink-0 items-center justify-center text-[var(--text-tertiary)] [touch-action:manipulation]"
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </EntradaItem>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </main>

      {borrado && (
        <AvisoDeshacer
          texto={`Borraste a ${borrado.cliente.nombre}`}
          onCerrar={() => setBorrado(null)}
          onDeshacer={() => {
            guardar(() => restaurarCliente(borrado.cliente, borrado.indice));
            setBorrado(null);
          }}
        />
      )}
      <BottomNav />
    </div>
  );
}
