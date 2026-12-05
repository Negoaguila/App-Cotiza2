'use client';

// Pantalla de REVISIÓN: lo último que ve la persona antes de crear la
// cotización. Muestra lo que el Parte de Voz entendió (cantidad × precio),
// deja editar, agregar y quitar, y separa lo que no se pudo reconocer para que
// lo resuelva. Nada se crea hasta que toca "Crear cotización", y crear NO envía
// nada: compartir es un paso aparte en el detalle.

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, Minus, Plus, Trash2, TriangleAlert } from 'lucide-react';
import type { NoReconocido } from '@/lib/parte-de-voz';
import { agregarPrecio, type Cliente, type CotizacionItem, type PriceItem } from '@/lib/appData';
import { calcularTotales } from '@/lib/calculos';
import { formatearMoneda, parsearMonto, redondear } from '@/lib/plantilla';
import { useAjustes } from '@/lib/useAjustes';
import { useCountUp } from '@/lib/useCountUp';
import { RESORTE } from '@/lib/movimiento';
import { haptico } from '@/lib/sensacion';
import { CampoMonto } from '@/components/app/Ui';

const cutCorner = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 20px 100%, 0 calc(100% - 20px))' } as const;
const campo =
  'h-12 w-full rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] outline-none focus-visible:border-[var(--accent)]';
const botonSecundario =
  'flex h-11 items-center justify-center rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] px-4 text-[16px] font-medium text-[var(--text-primary)] [touch-action:manipulation]';

export interface LineaEditable {
  key: string;
  nombre: string;
  cantidad: number;
  precio: number;
  aviso?: string;
}

export interface DatosConfirmados {
  clienteNombre: string;
  items: CotizacionItem[];
  notas: string;
}

interface Props {
  lineasIniciales: LineaEditable[];
  pendientesIniciales: NoReconocido[];
  precios: PriceItem[];
  clientes: Cliente[];
  clienteInicial: string;
  clienteSugerido?: string;
  onVolver: () => void;
  /** Devuelve un mensaje si no se pudo crear (p. ej. almacenamiento lleno); la pantalla lo muestra y sigue editable. */
  onConfirmar: (datos: DatosConfirmados) => string | void;
}

const MOTIVO: Record<NoReconocido['motivo'], string> = {
  'sin-coincidencia': 'No lo encontramos en tu lista de precios.',
  ambiguo: 'Coincide con más de un precio. Elige cuál es.',
  'sin-precio': 'No tienes este concepto en tu lista. Ponle un precio o ignóralo.',
};

function numero(v: string): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Mini formulario: nombre + precio escritos por la persona (nunca inventados). */
function FormPrecioNuevo({
  moneda,
  nombreInicial,
  etiqueta,
  onAgregar,
  onCancelar,
}: {
  moneda: string;
  nombreInicial: string;
  etiqueta: string;
  onAgregar: (nombre: string, precio: number, guardar: boolean) => void;
  onCancelar: () => void;
}) {
  const id = useId();
  const [nombre, setNombre] = useState(nombreInicial);
  const [precio, setPrecio] = useState('');
  const [guardar, setGuardar] = useState(true);
  const monto = parsearMonto(precio, moneda);
  const valido = nombre.trim().length > 0 && monto !== null;
  return (
    <div className="mt-3 flex flex-col gap-3">
      <input aria-label="Nombre del concepto" value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} />
      <input
        aria-label="Precio"
        type="text"
        inputMode="decimal"
        value={precio}
        onChange={(e) => setPrecio(e.target.value)}
        placeholder="Precio"
        className={campo}
      />
      <label htmlFor={`${id}-guardar`} className="flex min-h-11 items-center gap-3 text-[16px] text-[var(--text-secondary)]">
        <input id={`${id}-guardar`} type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} className="size-5 accent-[var(--accent)]" />
        Guardarlo en mi lista de precios
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={!valido}
          onClick={() => monto !== null && onAgregar(nombre.trim(), monto, guardar)}
          className="flex h-11 flex-1 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)] disabled:opacity-40 [touch-action:manipulation]"
        >
          {etiqueta}
        </button>
        <button type="button" onClick={onCancelar} className={botonSecundario}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

export function RevisionCotizacion({
  lineasIniciales,
  pendientesIniciales,
  precios: preciosIniciales,
  clientes,
  clienteInicial,
  clienteSugerido,
  onVolver,
  onConfirmar,
}: Props) {
  const reduce = useReducedMotion();
  const ajustes = useAjustes();
  const contador = useRef(lineasIniciales.length);
  const [lineas, setLineas] = useState<LineaEditable[]>(lineasIniciales);
  const [pendientes, setPendientes] = useState<NoReconocido[]>(pendientesIniciales);
  const [precios, setPrecios] = useState<PriceItem[]>(preciosIniciales);
  const [cliente, setCliente] = useState(clienteInicial || clienteSugerido || '');
  const [notas, setNotas] = useState('');
  const [formAbierto, setFormAbierto] = useState<string | null>(null); // 'manual' o índice de pendiente
  const [confirmando, setConfirmando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);

  const totales = useMemo(
    () => calcularTotales(lineas.map((l) => ({ cantidad: l.cantidad, precio: l.precio })), ajustes.impuestoTasa, ajustes.moneda),
    [lineas, ajustes.impuestoTasa, ajustes.moneda],
  );
  const dinero = (v: number) => formatearMoneda(v, ajustes);
  const totalAnimado = useCountUp(totales.total, 450);

  const nuevaKey = () => `l${++contador.current}`;
  const agregarLinea = (nombre: string, precio: number, cantidad = 1, aviso?: string) =>
    setLineas((prev) => [...prev, { key: nuevaKey(), nombre, precio, cantidad, aviso }]);
  const cambiar = (key: string, patch: Partial<LineaEditable>) =>
    setLineas((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  function agregarDeLista(id: string, cantidad = 1) {
    const p = precios.find((x) => x.id === id);
    if (p) agregarLinea(p.nombre, p.precio, cantidad);
  }
  function guardarPrecioNuevo(nombre: string, precio: number, guardar: boolean) {
    if (guardar) setPrecios(agregarPrecio(nombre, precio));
  }
  function resolverPendiente(indice: number) {
    setPendientes((prev) => prev.filter((_, i) => i !== indice));
    setFormAbierto(null);
  }

  useEffect(() => {
    // El aviso de "falta algo" se mantiene al día con lo que todavía falta (y se apaga al completarlo).
    setMensaje((m) => (m ? motivoBloqueo : m));
    setErrorGuardado(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cliente, lineas, pendientes]);

  const motivoBloqueo = !cliente.trim()
    ? 'Escribe para quién es la cotización.'
    : lineas.length === 0
      ? 'Agrega al menos un ítem.'
      : pendientes.length > 0
        ? 'Resuelve o ignora lo que no reconocimos.'
        : lineas.some((l) => l.cantidad < 1)
          ? 'Revisa las cantidades: mínimo 1.'
          : null;

  function confirmar() {
    if (confirmando) return;
    if (motivoBloqueo) {
      // El botón siempre está vivo: al tocarlo sin poder crear, dice qué falta y lleva al campo.
      setMensaje(motivoBloqueo);
      if (!cliente.trim()) document.getElementById('rev-cliente')?.focus();
      else if (pendientes.length > 0) document.getElementById('rev-pendientes')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    setMensaje(null);
    setErrorGuardado(null);
    setConfirmando(true);
    const error = onConfirmar({
      clienteNombre: cliente.trim(),
      items: lineas.map((l) => ({ nombre: l.nombre, precio: l.precio, cantidad: l.cantidad })),
      notas,
    });
    if (error) {
      setErrorGuardado(error);
      setConfirmando(false);
    }
  }

  const entrada = (i: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { ...RESORTE.entrada, delay: Math.min(i, 6) * 0.06 } };

  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col">
      <button
        type="button"
        onClick={onVolver}
        className="-ml-2 flex h-11 items-center gap-1 self-start px-2 text-[16px] font-medium text-[var(--text-secondary)] [touch-action:manipulation]"
      >
        <ChevronLeft size={18} aria-hidden="true" /> Editar dictado
      </button>

      <h1 className="mt-2 text-balance text-[28px] font-bold uppercase leading-[1.1] [font-family:var(--font-display)]">
        Revisa antes de <span className="text-[var(--accent-text)]">crear</span>
      </h1>
      <p className="mt-2 text-[16px] text-[var(--text-secondary)]">
        Revisa lo reconocido. Se crea solo cuando confirmes.
      </p>

      <label htmlFor="rev-cliente" className="mt-6 text-[16px] font-medium text-[var(--text-secondary)]">
        ¿Para quién es?
      </label>
      <input
        id="rev-cliente"
        list="rev-clientes"
        value={cliente}
        onChange={(e) => setCliente(e.target.value)}
        placeholder="Ej. Doña Rosa"
        className={`${campo} mt-2`}
      />
      <datalist id="rev-clientes">
        {clientes.map((c) => (
          <option key={c.id} value={c.nombre} />
        ))}
      </datalist>
      {clienteSugerido && cliente === clienteSugerido && (
        <p className="mt-1.5 text-[16px] text-[var(--text-tertiary)]">Revisa el nombre que reconocimos.</p>
      )}

      <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
        Lo que entendimos ({lineas.length})
      </p>
      {lineas.length === 0 ? (
        <p className="mt-3 text-[16px] text-[var(--text-secondary)]">
          Todavía no hay ítems. Agrégalos de tu lista de precios o resuelve lo pendiente.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          <AnimatePresence initial={false}>
          {lineas.map((l, i) => (
            <motion.li
              key={l.key}
              layout={!reduce}
              {...entrada(i)}
              exit={reduce ? undefined : { opacity: 0, x: -40, transition: RESORTE.salida }}
              className="bg-[var(--surface)] p-3"
              style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="pt-2 text-[16px] font-semibold leading-snug">{l.nombre}</p>
                <button
                  type="button"
                  aria-label={`Quitar ${l.nombre}`}
                  onClick={() => {
                    haptico('toque');
                    setLineas((prev) => prev.filter((x) => x.key !== l.key));
                  }}
                  className="flex size-11 shrink-0 items-center justify-center text-[var(--text-tertiary)] [touch-action:manipulation]"
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
              {l.aviso && (
                <p className="mt-1 flex items-start gap-1.5 text-[16px] leading-snug text-[var(--text-secondary)]">
                  <TriangleAlert size={13} className="mt-0.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                  {l.aviso}
                </p>
              )}
              <div className="mt-2 flex items-center gap-2">
                <div className="flex items-center">
                  <button
                    type="button"
                    aria-label={`Una unidad menos de ${l.nombre}`}
                    onClick={() => cambiar(l.key, { cantidad: Math.max(1, l.cantidad - 1) })}
                    className="flex size-11 items-center justify-center rounded-l-[var(--radius-button)] bg-[var(--surface-2)] [touch-action:manipulation]"
                  >
                    <Minus size={16} aria-hidden="true" />
                  </button>
                  <input
                    aria-label={`Cantidad de ${l.nombre}`}
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={l.cantidad}
                    onChange={(e) => cambiar(l.key, { cantidad: Math.max(0, Math.floor(numero(e.target.value))) })}
                    className="h-11 w-12 bg-[var(--bg)] text-center text-[16px] font-semibold tabular-nums outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
                  />
                  <button
                    type="button"
                    aria-label={`Una unidad más de ${l.nombre}`}
                    onClick={() => cambiar(l.key, { cantidad: l.cantidad + 1 })}
                    className="flex size-11 items-center justify-center rounded-r-[var(--radius-button)] bg-[var(--surface-2)] [touch-action:manipulation]"
                  >
                    <Plus size={16} aria-hidden="true" />
                  </button>
                </div>
                <span aria-hidden="true" className="text-[var(--text-tertiary)]">×</span>
                <CampoMonto
                  aria-label={`Precio unitario de ${l.nombre}`}
                  moneda={ajustes.moneda}
                  valor={l.precio}
                  onCambio={(n) => cambiar(l.key, { precio: n })}
                  className="h-11 min-w-0 flex-1 rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--bg)] px-3 text-right text-[16px] tabular-nums outline-none focus-visible:border-[var(--accent)]"
                />
              </div>
              <p className="mt-2 text-right text-[16px] tabular-nums text-[var(--text-secondary)]">
                {l.cantidad} × {dinero(l.precio)} = <b className="text-[var(--text-primary)]">{dinero(l.cantidad * l.precio)}</b>
              </p>
            </motion.li>
          ))}
          </AnimatePresence>
        </ul>
      )}

      {pendientes.length > 0 && (
        <section className="mt-8" aria-labelledby="rev-pendientes">
          <p id="rev-pendientes" className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-text)]">
            Por resolver ({pendientes.length})
          </p>
          <ul className="mt-3 flex flex-col gap-3">
            {pendientes.map((p, i) => {
              const abierto = formAbierto === String(i);
              const opciones = [...precios].sort((a, b) => Number(p.candidatos.includes(b.id)) - Number(p.candidatos.includes(a.id)));
              return (
                <li key={`${p.texto}-${i}`} className="bg-[var(--surface-2)] p-4" style={cutCorner}>
                  <p className="text-[16px] font-semibold">“{p.texto}”</p>
                  <p className="mt-1 text-[16px] text-[var(--text-secondary)]">{MOTIVO[p.motivo]}</p>
                  {!abierto && (
                    <div className="mt-3 flex flex-col gap-2">
                      {opciones.length > 0 && (
                        <select
                          aria-label={`Usar un precio de tu lista para “${p.texto}”`}
                          defaultValue=""
                          onChange={(e) => {
                            if (!e.target.value) return;
                            agregarDeLista(e.target.value, p.cantidad);
                            resolverPendiente(i);
                          }}
                          className={campo}
                        >
                          <option value="">Usar un precio de mi lista…</option>
                          {opciones.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.nombre} · {dinero(o.precio)}
                            </option>
                          ))}
                        </select>
                      )}
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setFormAbierto(String(i))} className={`${botonSecundario} flex-1`}>
                          Agregar con precio nuevo
                        </button>
                        <button type="button" onClick={() => resolverPendiente(i)} className={botonSecundario}>
                          Ignorar
                        </button>
                      </div>
                    </div>
                  )}
                  {abierto && (
                    <FormPrecioNuevo
                      moneda={ajustes.moneda}
                      nombreInicial={p.texto.replace(/^\s*(un|una|uno|\d+)\s+/i, '')}
                      etiqueta="Agregar a la cotización"
                      onCancelar={() => setFormAbierto(null)}
                      onAgregar={(nombre, precio, guardar) => {
                        guardarPrecioNuevo(nombre, precio, guardar);
                        agregarLinea(nombre, precio, p.cantidad);
                        resolverPendiente(i);
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="mt-4">
        {formAbierto === 'manual' ? (
          <div className="bg-[var(--surface-2)] p-4" style={cutCorner}>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">Ítem nuevo</p>
            <FormPrecioNuevo
              moneda={ajustes.moneda}
              nombreInicial=""
              etiqueta="Agregar a la cotización"
              onCancelar={() => setFormAbierto(null)}
              onAgregar={(nombre, precio, guardar) => {
                guardarPrecioNuevo(nombre, precio, guardar);
                agregarLinea(nombre, precio);
                setFormAbierto(null);
              }}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {precios.length > 0 && (
              <select
                aria-label="Agregar un ítem de tu lista de precios"
                value=""
                onChange={(e) => e.target.value && agregarDeLista(e.target.value)}
                className={campo}
              >
                <option value="">Agregar de mi lista de precios…</option>
                {precios.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nombre} · {dinero(o.precio)}
                  </option>
                ))}
              </select>
            )}
            <button type="button" onClick={() => setFormAbierto('manual')} className={botonSecundario}>
              <Plus size={16} className="mr-1.5" aria-hidden="true" /> Escribir un ítem nuevo
            </button>
          </div>
        )}
      </div>

      <div className="sombra-corte mt-8">
      <div className="bg-[var(--surface)] p-5" style={{ borderLeft: '3px solid var(--accent)', ...cutCorner }}>
        <dl className="flex flex-col gap-2 text-[16px]">
          <div className="flex justify-between">
            <dt className="text-[var(--text-secondary)]">Subtotal</dt>
            <dd className="tabular-nums">{dinero(totales.subtotal)}</dd>
          </div>
          {totales.impuestoTasa > 0 && (
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">
                {ajustes.impuestoNombre} ({totales.impuestoTasa}%)
              </dt>
              <dd className="tabular-nums">{dinero(totales.impuesto)}</dd>
            </div>
          )}
        </dl>
        <div className="mt-3 flex items-baseline justify-between border-t border-[color-mix(in_oklab,var(--text-tertiary)_25%,transparent)] pt-3">
          <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">Total</span>
          <span className="cifra-heroe text-[var(--accent-text)]">{dinero(redondear(totalAnimado, ajustes.moneda))}</span>
        </div>
        <p className="mt-3 text-[16px] leading-snug text-[var(--text-tertiary)]">
          Válida por {ajustes.vigenciaDias} días. El impuesto es una tasa simple que configuras en Negocio; no es una factura.
        </p>
      </div>
      </div>

      <label htmlFor="rev-notas" className="mt-6 text-[16px] font-medium text-[var(--text-secondary)]">
        Notas para el cliente (opcional)
      </label>
      <textarea
        id="rev-notas"
        value={notas}
        onChange={(e) => setNotas(e.target.value)}
        rows={3}
        maxLength={500}
        placeholder="Ej. Incluye materiales. Pago al terminar."
        className="mt-2 w-full resize-none rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] p-4 text-[16px] outline-none focus-visible:border-[var(--accent)]"
      />

      {/* Barra fija: total en vivo y confirmar siempre a la vista, aunque la lista sea larga. */}
      <div className="sticky bottom-0 z-10 -mx-5 mt-8 border-t border-[color-mix(in_oklab,var(--text-tertiary)_25%,transparent)] bg-[var(--bg)] px-5 pb-4 pt-3">
        <p
          role={mensaje || errorGuardado ? 'alert' : 'status'}
          className={`mb-2 text-center text-[16px] leading-snug ${mensaje || errorGuardado ? 'font-semibold text-[var(--color-error)]' : 'text-[var(--text-secondary)]'}`}
        >
          {errorGuardado ?? mensaje ?? 'Crear no la envía. Después decides si la compartes.'}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={confirmar}
            aria-disabled={confirmando}
            className="flex h-14 flex-1 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)] [touch-action:manipulation]"
          >
            {confirmando ? 'Creando…' : <>Crear cotización<span aria-hidden="true" className="mx-2 opacity-50">·</span><span className="cifra">{dinero(totales.total)}</span></>}
          </button>
        </div>
      </div>
    </div>
  );
}
