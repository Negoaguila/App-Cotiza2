'use client';

// Precios — la lista que el Parte de Voz usa para armar cada cotización.
// Buscar, editar en línea, agregar y borrar con "Deshacer".

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { getDemoSession } from '@/lib/demoSession';
import { actualizarPrecio, agregarPrecio, cargarPreciosEjemplo, eliminarPrecio, getPrecios, restaurarPrecio, type PriceItem } from '@/lib/appData';
import { normalizar } from '@/lib/parte-de-voz';
import { formatearMoneda, parsearMonto } from '@/lib/plantilla';
import { useAjustes } from '@/lib/useAjustes';
import { BottomNav } from '@/components/app/BottomNav';
import { AvisoDeshacer, EntradaItem, MensajeError, Skeleton, Vacio } from '@/components/app/Ui';

const cutCorner = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))' } as const;
const campo =
  'h-12 w-full rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]';

export default function Precios() {
  const router = useRouter();
  const ajustes = useAjustes();
  const [cargado, setCargado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [precios, setPrecios] = useState<PriceItem[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarForm, setMostrarForm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editPrecio, setEditPrecio] = useState('');
  const [borrado, setBorrado] = useState<{ item: PriceItem; indice: number } | null>(null);

  useEffect(() => {
    const s = getDemoSession();
    if (!s?.onboardingCompleto) {
      router.replace(s?.email ? '/onboarding' : '/registro');
      return;
    }
    const t = window.setTimeout(() => {
      setPrecios(getPrecios());
      setCargado(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, [router]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return q ? precios.filter((p) => normalizar(p.nombre).includes(q)) : precios;
  }, [precios, busqueda]);

  function guardar(fn: () => PriceItem[]) {
    try {
      setPrecios(fn());
      setError(null);
      return true;
    } catch {
      setError('No pudimos guardar el cambio: el almacenamiento de este dispositivo está lleno o bloqueado.');
      return false;
    }
  }

  function confirmarAgregar() {
    const valor = parsearMonto(precio, ajustes.moneda);
    if (!nombre.trim() || valor === null) {
      setHint('Escribe el nombre y un precio válido (solo números).');
      return;
    }
    if (guardar(() => agregarPrecio(nombre.trim(), valor))) {
      setNombre('');
      setPrecio('');
      setHint(null);
      setMostrarForm(false);
    }
  }

  function empezarEdicion(p: PriceItem) {
    setEditando(p.id);
    setEditNombre(p.nombre);
    setEditPrecio(String(p.precio));
    setHint(null);
  }

  function confirmarEdicion() {
    const valor = parsearMonto(editPrecio, ajustes.moneda);
    if (!editNombre.trim() || valor === null) {
      setHint('Revisa el nombre y el precio antes de guardar.');
      return;
    }
    if (guardar(() => actualizarPrecio(editando!, { nombre: editNombre.trim(), precio: valor }))) setEditando(null);
  }

  function borrar(p: PriceItem) {
    const indice = precios.findIndex((x) => x.id === p.id);
    if (guardar(() => eliminarPrecio(p.id))) setBorrado({ item: p, indice });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--text-primary)] [font-family:var(--font-body)]">
      <header className="flex items-center justify-between px-5 pt-6">
        <h1 className="text-[22px] font-bold uppercase [font-family:var(--font-display)]">Tus precios</h1>
        <button
          type="button"
          aria-label="Agregar precio"
          aria-expanded={mostrarForm}
          onClick={() => setMostrarForm((v) => !v)}
          className="flex size-11 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[var(--on-accent)] [touch-action:manipulation]"
        >
          <Plus size={22} aria-hidden="true" />
        </button>
      </header>

      <main className="flex-1 px-5 pb-[calc(var(--barra-inferior,0px)+16px)] pt-4">
        {!cargado ? (
          <Skeleton filas={4} alto={64} />
        ) : (
          <>
            {error && <MensajeError texto={error} />}
            {mostrarForm && (
              <div className="mb-4 flex flex-col gap-3 bg-[var(--surface-2)] p-4" style={cutCorner}>
                <input aria-label="Nombre del precio" autoFocus value={nombre} onChange={(e) => { setNombre(e.target.value); setHint(null); }} placeholder="Ej. Cambio de enchufe" className={campo} />
                <input aria-label="Precio" value={precio} onChange={(e) => { setPrecio(e.target.value); setHint(null); }} inputMode="decimal" placeholder="Ej. 25" className={campo} />
                {hint && !editando && <p role="alert" className="text-[16px] text-[var(--color-error)]">{hint}</p>}
                <button type="button" onClick={confirmarAgregar} className="flex h-14 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)] [touch-action:manipulation]">
                  Agregar a la lista
                </button>
              </div>
            )}

            {precios.length > 0 && (
              <div className="relative mb-4">
                <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Buscar en tus precios"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar precio…"
                  className={`${campo} pl-10`}
                />
              </div>
            )}

            {precios.length === 0 ? (
              <Vacio
                ilustracion="precios"
                titulo="Aún no tienes precios"
                texto="El Parte de Voz arma tus cotizaciones con esta lista. Agrega el primero."
                accion={
                  <div className="flex flex-col gap-2">
                    <button type="button" onClick={() => guardar(() => cargarPreciosEjemplo(getDemoSession()?.oficio ?? null))} className="flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)]">
                      Cargar precios de ejemplo de mi oficio
                    </button>
                    <button type="button" onClick={() => setMostrarForm(true)} className="flex h-[52px] w-full items-center justify-center rounded-[var(--radius-button)] border-2 border-[color-mix(in_oklab,var(--text-primary)_35%,transparent)] text-[16px] font-semibold">
                      Agregar un precio mío
                    </button>
                  </div>
                }
              />
            ) : visibles.length === 0 ? (
              <Vacio ilustracion="busqueda" titulo="Sin resultados" texto={`No hay precios que coincidan con «${busqueda}».`} />
            ) : (
              <ul className="flex flex-col gap-3">
                {visibles.map((p, idx) =>
                  editando === p.id ? (
                    <li key={p.id} className="flex flex-col gap-3 bg-[var(--surface-2)] p-4" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
                      <input aria-label="Nombre" value={editNombre} onChange={(e) => setEditNombre(e.target.value)} className={campo} />
                      <input aria-label="Precio" value={editPrecio} onChange={(e) => setEditPrecio(e.target.value)} inputMode="decimal" className={campo} />
                      {hint && <p role="alert" className="text-[16px] text-[var(--color-error)]">{hint}</p>}
                      <div className="flex gap-2">
                        <button type="button" onClick={confirmarEdicion} className="flex h-14 flex-1 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)]">Guardar</button>
                        <button type="button" onClick={() => setEditando(null)} className="flex h-12 items-center justify-center rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] px-4 text-[16px]">Cancelar</button>
                      </div>
                    </li>
                  ) : (
                    <EntradaItem key={p.id} i={idx} className="flex items-center bg-[var(--surface)]" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
                      <button type="button" onClick={() => empezarEdicion(p)} className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 py-2 pl-4 pr-2 text-left transition-transform duration-150 active:scale-[0.99] [touch-action:manipulation]">
                        {/* El nombre accesible contiene el texto visible (WCAG 2.5.3): el prefijo solo se oye. */}
                        <span className="sr-only">Editar </span>
                        <span className="min-w-0 text-[16px] font-semibold leading-snug">{p.nombre}</span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="cifra text-[18px] font-bold text-[var(--accent-text)] [font-family:var(--font-display)]">{formatearMoneda(p.precio, ajustes)}</span>
                          <Pencil size={14} className="text-[var(--text-tertiary)]" aria-hidden="true" />
                        </span>
                      </button>
                      <button type="button" aria-label={`Eliminar ${p.nombre}`} onClick={() => borrar(p)} className="flex size-12 shrink-0 items-center justify-center text-[var(--text-tertiary)] [touch-action:manipulation]">
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </EntradaItem>
                  ),
                )}
              </ul>
            )}
          </>
        )}
      </main>

      {borrado && (
        <AvisoDeshacer
          texto={`Borraste «${borrado.item.nombre}»`}
          onCerrar={() => setBorrado(null)}
          onDeshacer={() => {
            guardar(() => restaurarPrecio(borrado.item, borrado.indice));
            setBorrado(null);
          }}
        />
      )}
      <BottomNav />
    </div>
  );
}
