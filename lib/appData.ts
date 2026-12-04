// Datos LOCALES simulados (localStorage) para la app interna — mismo patrón que
// demoSession.ts: quien compre esta plantilla conecta su propio Supabase/base de
// datos real (25-BASE-DE-DATOS.md); esta capa solo deja el flujo demostrable de
// punta a punta sin backend. Nunca se usa en producción.

import { calcularTotales, sumarDias } from './calculos';
import { normalizar } from './parte-de-voz';
import { preciosDelOficio, tipoDeTrabajo, tiposDeOficio, type ConceptoTrabajo } from './trabajos';
import type { TonoSeguimiento } from './seguimiento';
import { AJUSTES_DEFAULT, MONEDA_PLANTILLA, formatearNumeroCotizacion, type Ajustes } from './plantilla';

export interface PriceItem {
  id: string;
  nombre: string;
  precio: number;
}

export interface Cliente {
  id: string;
  nombre: string;
  telefono?: string;
  /** Dato de ejemplo que la plantilla dejó al entrar: se muestra marcado. */
  ejemplo?: boolean;
}

export interface CotizacionItem {
  nombre: string;
  precio: number;
  cantidad: number;
}

export type EstadoCotizacion = 'enviada' | 'aceptada' | 'cobrada';

export interface Cotizacion {
  id: string;
  /** Consecutivo visible: COT-0001. */
  numero: string;
  clienteId?: string;
  clienteNombre: string;
  items: CotizacionItem[];
  subtotal: number;
  impuestoNombre: string;
  impuestoTasa: number;
  impuesto: number;
  total: number;
  moneda: string;
  notas?: string;
  /** Hasta cuándo es válida la cotización. */
  vigenciaISO: string;
  /** Lo marca la persona; la plantilla no envía ni cobra nada por sí sola. */
  estado: EstadoCotizacion;
  fechaISO: string;
  /** Marca de fecha del momento en que se pasó a cada estado. */
  fechasEstado: Partial<Record<EstadoCotizacion, string>>;
  /** Cuándo la persona abrió WhatsApp para dar seguimiento (no es un envío automático). */
  seguimientos?: Array<{ fechaISO: string; tono: TonoSeguimiento }>;
  /** Cotización de ejemplo que la plantilla dejó al entrar: se muestra marcada y no es del usuario. */
  ejemplo?: boolean;
}

const KEYS = {
  precios: 'cotizaya_precios',
  clientes: 'cotizaya_clientes',
  cotizaciones: 'cotizaya_cotizaciones',
  seeded: 'cotizaya_datos_semilla',
  ajustes: 'cotizaya_ajustes',
} as const;

function leer<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const valor = JSON.parse(raw) as T;
    // Datos con forma equivocada (JSON editado a mano o de otra versión) no deben romper pantallas.
    if (Array.isArray(fallback) && !Array.isArray(valor)) return fallback;
    if (!Array.isArray(fallback) && typeof fallback === 'object' && (typeof valor !== 'object' || valor === null || Array.isArray(valor))) return fallback;
    return valor;
  } catch {
    return fallback;
  }
}

function escribir<T>(key: string, value: T): void {
  if (typeof window !== 'undefined') window.localStorage.setItem(key, JSON.stringify(value));
}

// Identificador opaco y aleatorio: sin fecha ni datos del negocio o del cliente (van en URLs de las rutas).
function nuevoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

/** Ajustes del negocio (país, moneda, impuesto, vigencia, idioma de dictado).
 * Se completan con los valores por defecto de lib/plantilla.ts. */
export function getAjustes(): Ajustes {
  // La moneda es siempre la de la plantilla (USD), aunque se haya guardado otra en una versión anterior.
  return { ...AJUSTES_DEFAULT, ...leer<Partial<Ajustes>>(KEYS.ajustes, {}), moneda: MONEDA_PLANTILLA };
}
export function guardarAjustes(patch: Partial<Ajustes>): Ajustes {
  const next = { ...getAjustes(), ...patch };
  escribir(KEYS.ajustes, next);
  return next;
}

/** Nombre que lleva una cotización creada en el onboarding hasta que la persona pone el del cliente.
 * El onboarding no pide datos del cliente final: ese nombre se pone al mandar la cotización. */
export const CLIENTE_POR_DEFINIR = 'Cliente por definir';

/** La app nunca se enseña vacía (32-DEL-MVP-AL-PRODUCTO.md): si la persona salta el ejemplo del
 * onboarding, al entrar por primera vez a la app interna se siembra la lista de precios del oficio,
 * un cliente de ejemplo y una cotización de ejemplo marcada. Si ya creó su primera cotización en el
 * onboarding, `crearPrimeraCotizacion` deja la marca de semilla y esto no escribe nada. */
export function sembrarDatosSiHaceFalta(oficio: string | null): void {
  if (typeof window === 'undefined') return;
  if (window.localStorage.getItem(KEYS.seeded)) return;

  const precios: PriceItem[] = preciosDelOficio(oficio).map((p) => ({ id: nuevoId(), ...p }));
  escribir(KEYS.precios, precios);

  // Sin teléfono de ejemplo: un número inventado haría que "Compartir" abriera un chat con un desconocido.
  const clientes: Cliente[] = [{ id: nuevoId(), nombre: 'Doña Rosa', ejemplo: true }];
  escribir(KEYS.clientes, clientes);

  // La semilla nace con 3 días: así "Para seguir hoy" se ve con datos reales.
  const ahora = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const ajustes = getAjustes();
  const items: CotizacionItem[] = tiposDeOficio(oficio)[0].conceptos.map((c) => ({ ...c, cantidad: 1 }));
  const total = items.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
  // Sin impuesto en la semilla: es un ejemplo de muestra, no una cotización de la persona.
  const cotizaciones: Cotizacion[] = [
    {
      id: nuevoId(),
      numero: formatearNumeroCotizacion(1),
      clienteId: clientes[0].id,
      clienteNombre: 'Doña Rosa',
      items,
      subtotal: total,
      impuestoNombre: ajustes.impuestoNombre,
      impuestoTasa: 0,
      impuesto: 0,
      total,
      moneda: ajustes.moneda,
      vigenciaISO: sumarDias(ahora, ajustes.vigenciaDias),
      estado: 'enviada',
      fechaISO: ahora,
      fechasEstado: { enviada: ahora },
      ejemplo: true,
    },
  ];
  escribir(KEYS.cotizaciones, cotizaciones);

  window.localStorage.setItem(KEYS.seeded, '1');
}

/** Agrega los precios de ejemplo del oficio (los que no existan ya), para arrancar sin partir de cero. */
export function cargarPreciosEjemplo(oficio: string | null): PriceItem[] {
  const base: ConceptoTrabajo[] = preciosDelOficio(oficio);
  const actuales = getPrecios();
  const faltan = base.filter((b) => !actuales.some((p) => p.nombre.toLowerCase() === b.nombre.toLowerCase()));
  const next = [...actuales, ...faltan.map((p) => ({ id: nuevoId(), ...p }))];
  escribir(KEYS.precios, next);
  return next;
}

/** Borra los datos de trabajo de este dispositivo (precios, clientes, cotizaciones, ajustes y semilla).
 * Se usa al registrar una cuenta DISTINTA: nadie debe heredar los clientes de otra persona. */
export function limpiarDatosLocales(): void {
  if (typeof window === 'undefined') return;
  for (const k of Object.values(KEYS)) window.localStorage.removeItem(k);
}

export function getPrecios(): PriceItem[] {
  return leer<PriceItem[]>(KEYS.precios, []);
}
export function agregarPrecio(nombre: string, precio: number): PriceItem[] {
  const actuales = getPrecios();
  const next = [...actuales, { id: nuevoId(), nombre, precio }];
  escribir(KEYS.precios, next);
  return next;
}
export function actualizarPrecio(id: string, patch: Partial<Pick<PriceItem, 'nombre' | 'precio'>>): PriceItem[] {
  const next = getPrecios().map((p) => (p.id === id ? { ...p, ...patch } : p));
  escribir(KEYS.precios, next);
  return next;
}
/** Vuelve a poner un precio borrado en su posición (para "Deshacer"). */
export function restaurarPrecio(item: PriceItem, indice: number): PriceItem[] {
  const next = getPrecios().filter((p) => p.id !== item.id);
  next.splice(Math.min(indice, next.length), 0, item);
  escribir(KEYS.precios, next);
  return next;
}
export function eliminarPrecio(id: string): PriceItem[] {
  const next = getPrecios().filter((p) => p.id !== id);
  escribir(KEYS.precios, next);
  return next;
}

export function getClientes(): Cliente[] {
  return leer<Cliente[]>(KEYS.clientes, []);
}
export function getCliente(id: string): Cliente | null {
  return getClientes().find((c) => c.id === id) ?? null;
}
export function agregarCliente(nombre: string, telefono?: string): Cliente[] {
  const next = [...getClientes(), { id: nuevoId(), nombre, telefono }];
  escribir(KEYS.clientes, next);
  return next;
}
export function restaurarCliente(cliente: Cliente, indice: number): Cliente[] {
  const next = getClientes().filter((c) => c.id !== cliente.id);
  next.splice(Math.min(indice, next.length), 0, cliente);
  escribir(KEYS.clientes, next);
  return next;
}
export function actualizarCliente(id: string, patch: Partial<Pick<Cliente, 'nombre' | 'telefono'>>): Cliente[] {
  const next = getClientes().map((c) => (c.id === id ? { ...c, ...patch } : c));
  escribir(KEYS.clientes, next);
  return next;
}
export function eliminarCliente(id: string): Cliente[] {
  const next = getClientes().filter((c) => c.id !== id);
  escribir(KEYS.clientes, next);
  return next;
}

/** Busca un cliente por nombre (sin importar mayúsculas) o lo crea si no
 * existe — así "Dictar cotización" nunca deja una cotización huérfana sin
 * cliente, y el historial por cliente (57-AVATAR, alcance v1) siempre tiene
 * a quién agrupar. */
export function getOCrearClientePorNombre(nombre: string): Cliente {
  const limpio = nombre.trim() || 'Cliente nuevo';
  // Sin importar mayúsculas ni tildes: "Doña Rosa" y "dona rosa" son el mismo cliente.
  const existente = getClientes().find((c) => normalizar(c.nombre) === normalizar(limpio));
  if (existente) return existente;
  const next = agregarCliente(limpio);
  return next[next.length - 1];
}

/** Completa cotizaciones guardadas con una versión anterior del modelo
 * (sin cantidad, impuesto, número ni fechas) y las vuelve a guardar. */
function normalizarGuardadas(crudas: Partial<Cotizacion>[]): { lista: Cotizacion[]; cambio: boolean } {
  const ajustes = getAjustes();
  let cambio = false;
  let ultimo = crudas.reduce((max, c) => Math.max(max, Number(/(\d+)$/.exec(c.numero ?? '')?.[1] ?? 0)), 0);
  const lista = crudas.map((c) => {
    const fecha = c.fechaISO ?? new Date().toISOString();
    const estado = c.estado ?? 'enviada';
    const items = (c.items ?? []).map((it) => ({ ...it, cantidad: it.cantidad ?? 1 }));
    const subtotal = c.subtotal ?? c.total ?? items.reduce((a, it) => a + it.precio * it.cantidad, 0);
    const completa: Cotizacion = {
      id: c.id ?? nuevoId(),
      numero: c.numero ?? formatearNumeroCotizacion(++ultimo),
      clienteId: c.clienteId,
      clienteNombre: c.clienteNombre ?? 'Cliente',
      items,
      subtotal,
      impuestoNombre: c.impuestoNombre ?? ajustes.impuestoNombre,
      impuestoTasa: c.impuestoTasa ?? 0,
      impuesto: c.impuesto ?? 0,
      total: c.total ?? subtotal,
      moneda: c.moneda ?? ajustes.moneda,
      notas: c.notas,
      vigenciaISO: c.vigenciaISO ?? sumarDias(fecha, ajustes.vigenciaDias),
      estado,
      fechaISO: fecha,
      fechasEstado: c.fechasEstado ?? { [estado]: fecha },
      // Sin esto, cada lectura borraba el historial de seguimiento y la marca de ejemplo.
      seguimientos: c.seguimientos,
      ejemplo: c.ejemplo,
    };
    if (!c.numero || !c.fechasEstado || c.subtotal === undefined) cambio = true;
    return completa;
  });
  return { lista, cambio };
}

export function getCotizaciones(): Cotizacion[] {
  const crudas = leer<Partial<Cotizacion>[]>(KEYS.cotizaciones, []);
  const { lista, cambio } = normalizarGuardadas(crudas);
  if (cambio) escribir(KEYS.cotizaciones, lista);
  return lista;
}
/** Anota que se abrió WhatsApp para dar seguimiento (la plantilla no puede saber si se envió). */
export function registrarSeguimiento(id: string, tono: TonoSeguimiento): Cotizacion | null {
  let actualizada: Cotizacion | null = null;
  const next = getCotizaciones().map((c) => {
    if (c.id !== id) return c;
    actualizada = { ...c, seguimientos: [...(c.seguimientos ?? []), { fechaISO: new Date().toISOString(), tono }] };
    return actualizada;
  });
  if (actualizada) escribir(KEYS.cotizaciones, next);
  return actualizada;
}

export function eliminarCotizacion(id: string): boolean {
  const antes = getCotizaciones();
  const despues = antes.filter((c) => c.id !== id);
  if (despues.length === antes.length) return false;
  escribir(KEYS.cotizaciones, despues);
  return true;
}
/** Vuelve a guardar una cotización borrada (para "Deshacer"), en su orden por número. */
export function restaurarCotizacion(c: Cotizacion): void {
  const todas = getCotizaciones().filter((x) => x.id !== c.id);
  todas.push(c);
  todas.sort((a, b) => a.fechaISO.localeCompare(b.fechaISO));
  escribir(KEYS.cotizaciones, todas);
}

export function getUltimaCotizacion(): Cotizacion | null {
  const todas = getCotizaciones();
  return todas.length ? todas[todas.length - 1] : null;
}
export function getCotizacion(id: string): Cotizacion | null {
  return getCotizaciones().find((c) => c.id === id) ?? null;
}
export function getCotizacionesPorCliente(clienteId: string): Cotizacion[] {
  return getCotizaciones()
    .filter((c) => c.clienteId === clienteId)
    .reverse();
}
export interface DatosCotizacion {
  clienteId?: string;
  clienteNombre: string;
  items: CotizacionItem[];
  notas?: string;
}

/** Crea y guarda la cotización con totales, número consecutivo y vigencia.
 * Solo se llama tras la confirmación explícita de la persona en la pantalla de
 * revisión; nunca se envía nada: compartir es un paso aparte. */
export function crearCotizacion(datos: DatosCotizacion): Cotizacion {
  const ajustes = getAjustes();
  const existentes = getCotizaciones();
  const ultimo = existentes.reduce((max, c) => Math.max(max, Number(/(\d+)$/.exec(c.numero)?.[1] ?? 0)), 0);
  const ahora = new Date().toISOString();
  const totales = calcularTotales(
    datos.items.map((i) => ({ cantidad: i.cantidad, precio: i.precio })),
    ajustes.impuestoTasa,
    ajustes.moneda,
  );
  const nueva: Cotizacion = {
    id: nuevoId(),
    numero: formatearNumeroCotizacion(ultimo + 1),
    clienteId: datos.clienteId,
    clienteNombre: datos.clienteNombre,
    items: datos.items,
    subtotal: totales.subtotal,
    impuestoNombre: ajustes.impuestoNombre,
    impuestoTasa: totales.impuestoTasa,
    impuesto: totales.impuesto,
    total: totales.total,
    moneda: ajustes.moneda,
    notas: datos.notas?.trim() || undefined,
    vigenciaISO: sumarDias(ahora, ajustes.vigenciaDias),
    estado: 'enviada',
    fechaISO: ahora,
    fechasEstado: { enviada: ahora },
  };
  escribir(KEYS.cotizaciones, [...existentes, nueva]);
  return nueva;
}

/** Primera cotización del onboarding: deja la lista de precios del oficio (si no hay ninguna),
 * marca los datos como sembrados (así la app no añade el ejemplo encima) y crea la cotización
 * con el trabajo que eligió la persona, sin nombre de cliente todavía. */
export function crearPrimeraCotizacion(oficio: string | null, conceptos: ConceptoTrabajo[]): Cotizacion {
  if (getPrecios().length === 0) {
    escribir(KEYS.precios, preciosDelOficio(oficio).map((p) => ({ id: nuevoId(), ...p })));
  }
  window.localStorage.setItem(KEYS.seeded, '1');
  return crearCotizacion({
    clienteNombre: CLIENTE_POR_DEFINIR,
    items: conceptos.map((c) => ({ nombre: c.nombre, precio: c.precio, cantidad: 1 })),
  });
}

/** Pone el nombre del cliente a una cotización que lo tenía por definir (o cualquiera). Crea el cliente
 * en la lista si no existe. Devuelve la cotización actualizada o null si no existe o el nombre está vacío. */
export function asignarClienteCotizacion(id: string, nombre: string): Cotizacion | null {
  const limpio = nombre.trim();
  if (!limpio) return null;
  const cliente = getOCrearClientePorNombre(limpio);
  let actualizada: Cotizacion | null = null;
  const next = getCotizaciones().map((c) => {
    if (c.id !== id) return c;
    actualizada = { ...c, clienteId: cliente.id, clienteNombre: cliente.nombre };
    return actualizada;
  });
  if (!actualizada) return null;
  escribir(KEYS.cotizaciones, next);
  return actualizada;
}

/** Cambia solamente el estado de una cotización local existente. No crea un
 * registro nuevo: el historial del cliente siempre conserva la misma pieza de
 * trabajo mientras pasa de enviada a aceptada o cobrada. */
export function actualizarEstadoCotizacion(id: string, estado: EstadoCotizacion): Cotizacion | null {
  const orden: EstadoCotizacion[] = ['enviada', 'aceptada', 'cobrada'];
  let actualizada: Cotizacion | null = null;
  const next = getCotizaciones().map((cotizacion) => {
    if (cotizacion.id !== id) return cotizacion;
    // La marca de fecha es del momento del cambio; si se retrocede, se borran
    // las marcas de los estados posteriores para que no queden fechas falsas.
    const fechasEstado: Cotizacion['fechasEstado'] = {};
    for (const e of orden.slice(0, orden.indexOf(estado))) {
      if (cotizacion.fechasEstado[e]) fechasEstado[e] = cotizacion.fechasEstado[e];
    }
    fechasEstado[estado] = cotizacion.estado === estado && cotizacion.fechasEstado[estado] ? cotizacion.fechasEstado[estado] : new Date().toISOString();
    actualizada = { ...cotizacion, estado, fechasEstado };
    return actualizada;
  });
  if (!actualizada) return null;
  escribir(KEYS.cotizaciones, next);
  return actualizada;
}
