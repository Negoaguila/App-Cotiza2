'use client';

// Cotización escrita: alternativa a dictar para cuando el oficio necesita
// preparar el documento con calma. Eliges precios ya guardados y pasas a la
// MISMA pantalla de revisión que el dictado: nada se crea sin confirmar.

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ListChecks, Minus, Plus } from 'lucide-react';
import { getDemoSession, setDemoSession } from '@/lib/demoSession';
import { RevisionCotizacion, type DatosConfirmados } from '@/components/app/RevisionCotizacion';
import { useAjustes } from '@/lib/useAjustes';
import { CUPO_GRATIS, formatearMoneda } from '@/lib/plantilla';
import { haptico } from '@/lib/sensacion';
import { registrarEvento } from '@/lib/analitica';
import {
  crearCotizacion,
  getClientes,
  getOCrearClientePorNombre,
  getPrecios,
  type Cliente,
  type PriceItem,
} from '@/lib/appData';

const cutCorner = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 20px 100%, 0 calc(100% - 20px))' } as const;

export default function EscribirCotizacion() {
  const router = useRouter();
  const [precios, setPrecios] = useState<PriceItem[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
  const [clienteNombre, setClienteNombre] = useState('');
  const [cargado, setCargado] = useState(false);
  const [limiteAlcanzado, setLimiteAlcanzado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revisando, setRevisando] = useState(false);
  const ajustes = useAjustes();
  const dinero = (v: number) => formatearMoneda(v, ajustes);

  useEffect(() => {
    const sesion = getDemoSession();
    if (!sesion?.onboardingCompleto) {
      router.replace(sesion?.email ? '/onboarding' : '/registro');
      return;
    }

    // La lectura de localStorage ocurre después del primer render para no
    // mezclar datos del navegador con el HTML que generó el servidor.
    const timer = window.setTimeout(() => {
      setLimiteAlcanzado(sesion.plan === 'gratis' && sesion.cotizacionesEsteMes >= CUPO_GRATIS);
      setPrecios(getPrecios());
      setClientes(getClientes());
      setCargado(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  const items = useMemo(
    () => precios.filter((precio) => seleccionados.includes(precio.id)),
    [precios, seleccionados],
  );
  const total = useMemo(() => items.reduce((acumulado, item) => acumulado + item.precio, 0), [items]);

  function alternarItem(id: string) {
    setSeleccionados((actuales) =>
      actuales.includes(id) ? actuales.filter((actual) => actual !== id) : [...actuales, id],
    );
    setError(null);
  }

  function revisar() {
    if (!clienteNombre.trim()) {
      setError('Escribe el nombre del cliente antes de revisar.');
      return;
    }
    if (items.length === 0) {
      setError('Agrega al menos un precio de tu lista.');
      return;
    }
    setRevisando(true);
  }

  function confirmar(datos: DatosConfirmados): string | void {
    try {
      const sesion = getDemoSession();
      const cliente = getOCrearClientePorNombre(datos.clienteNombre);
      const nueva = crearCotizacion({
        clienteId: cliente.id,
        clienteNombre: cliente.nombre,
        items: datos.items,
        notas: datos.notas,
      });
      try {
        if (sesion?.plan === 'gratis') setDemoSession({ cotizacionesEsteMes: sesion.cotizacionesEsteMes + 1 });
      } catch {
        /* el contador falló, la cotización ya existe: no se duplica al reintentar */
      }
      registrarEvento('cotizacion_creada', { origen: 'escrita', items: datos.items.length });
      haptico('ok');
      router.push(`/app/cotizacion/${nueva.id}`);
    } catch {
      return 'No hay espacio en este dispositivo para guardarla. Quita el logo en Negocio o borra cotizaciones viejas e inténtalo de nuevo.';
    }
  }

  if (!cargado) return null;

  return (
    <main className="relative flex min-h-dvh flex-col bg-[var(--bg)] px-5 py-6 text-[var(--text-primary)] [font-family:var(--font-body)]">
      <div
        aria-hidden="true"
        className="cy-glow pointer-events-none absolute inset-0 -z-10"
        style={{ background: 'radial-gradient(700px 420px at 50% 0%, color-mix(in oklab, var(--accent) 30%, transparent) 0%, transparent 60%)' }}
      />
      {!revisando && <header className="flex h-11 items-center gap-3">
        <button
          type="button"
          aria-label="Volver"
          onClick={() => router.push('/app')}
          className="flex size-11 items-center justify-center text-[var(--text-secondary)] [touch-action:manipulation]"
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">Nueva cotización</p>
      </header>}

      {revisando ? (
        <RevisionCotizacion
          lineasIniciales={items.map((p) => ({ key: p.id, nombre: p.nombre, cantidad: 1, precio: p.precio }))}
          pendientesIniciales={[]}
          precios={precios}
          clientes={clientes}
          clienteInicial={clienteNombre}
          onVolver={() => setRevisando(false)}
          onConfirmar={confirmar}
        />
      ) : limiteAlcanzado ? (
        <section className="mx-auto flex w-full max-w-[400px] flex-1 flex-col items-center justify-center text-center">
          <h1 className="text-balance text-[28px] font-bold uppercase leading-[1.15] [font-family:var(--font-display)]">
            Llegaste al límite <span className="text-[var(--accent-text)]">gratis</span> del mes
          </h1>
          <p className="mt-3 text-[16px] text-[var(--text-secondary)]">
            Ya usaste tus {CUPO_GRATIS} cotizaciones gratis. Con un plan pago puedes seguir escribiendo sin límite.
          </p>
          <button
            type="button"
            onClick={() => router.push('/paywall')}
            className="mt-8 flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] [touch-action:manipulation]"
          >
            Ver planes
          </button>
        </section>
      ) : (
        <section className="mx-auto flex w-full max-w-[400px] flex-1 flex-col pb-8 pt-8">
          <h1 className="text-balance text-[28px] font-bold uppercase leading-[1.1] [font-family:var(--font-display)]">
            Escribe tu <span className="text-[var(--accent-text)]">cotización</span>
          </h1>
          <p className="mt-2 text-[16px] text-[var(--text-secondary)]">
            Elige los precios que ya guardaste. Puedes revisarla antes de compartirla.
          </p>

          <label htmlFor="cliente" className="mt-6 text-[16px] font-medium text-[var(--text-secondary)]">
            ¿Para quién es?
          </label>
          <input
            id="cliente"
            list="clientes-existentes"
            value={clienteNombre}
            onChange={(event) => {
              setClienteNombre(event.target.value);
              if (error) setError(null);
            }}
            placeholder="Ej. Doña Rosa"
            className="mt-2 h-12 rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]"
          />
          <datalist id="clientes-existentes">
            {clientes.map((cliente) => <option key={cliente.id} value={cliente.nombre} />)}
          </datalist>

          <div className="mt-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">Tu lista de precios</p>
            {precios.length === 0 ? (
              <div className="mt-3 bg-[var(--surface)] p-4" style={cutCorner}>
                <p className="text-[16px] text-[var(--text-secondary)]">Agrega precios primero para poder escribir una cotización.</p>
                <button type="button" onClick={() => router.push("/app/precios")} className="mt-3 flex min-h-11 items-center text-[16px] font-semibold text-[var(--accent-text)]">
                  Ir a mis precios
                </button>
              </div>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {precios.map((precio) => {
                  const agregado = seleccionados.includes(precio.id);
                  return (
                    <li key={precio.id} className="flex items-center justify-between bg-[var(--surface)] p-3" style={cutCorner}>
                      <div className="min-w-0 pr-3">
                        <p className="truncate text-[16px] font-medium">{precio.nombre}</p>
                        <p className="mt-0.5 text-[16px] tabular-nums text-[var(--text-secondary)]">{dinero(precio.precio)}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={agregado ? `Quitar ${precio.nombre}` : `Agregar ${precio.nombre}`}
                        onClick={() => alternarItem(precio.id)}
                        className={`flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-button)] [touch-action:manipulation] ${agregado ? 'bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] text-[var(--accent-text)]' : 'bg-[var(--surface-2)] text-[var(--text-secondary)]'}`}
                      >
                        {agregado ? <Minus size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-6 bg-[var(--surface-2)] p-5" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">Borrador (antes de impuestos)</p>
            {items.length === 0 ? (
              <p className="mt-3 text-[16px] text-[var(--text-secondary)]">Aún no agregas ningún precio.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2 text-[16px]">
                {items.map((item) => <li key={item.id} className="flex justify-between gap-4"><span>{item.nombre}</span><span className="tabular-nums text-[var(--text-secondary)]">{dinero(item.precio)}</span></li>)}
              </ul>
            )}
            <div className="mt-4 flex justify-between border-t border-[color-mix(in_oklab,var(--text-tertiary)_25%,transparent)] pt-3">
              <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">Total</span>
              <span className="text-[22px] font-bold tabular-nums text-[var(--accent-text)] [font-family:var(--font-display)]">{dinero(total)}</span>
            </div>
          </div>

          {error && <p role="alert" className="mt-3 text-[16px] text-[var(--color-error)]">{error}</p>}
          <button
            type="button"
            onClick={revisar}
            className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] [touch-action:manipulation]"
          >
            <ListChecks size={18} aria-hidden="true" />
            Revisar cotización
          </button>
        </section>
      )}
    </main>
  );
}
