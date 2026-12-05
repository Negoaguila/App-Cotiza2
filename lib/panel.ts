// Cifras del panel "Hoy" y del historial por cliente. Puro y probado.

import { SEGUIMIENTO_DIAS } from './plantilla';
import type { Cotizacion } from './appData';

type Basica = Pick<Cotizacion, 'total' | 'estado' | 'fechaISO'> & Partial<Pick<Cotizacion, 'fechasEstado' | 'seguimientos'>>;

export function diasEntre(desdeISO: string, hasta: Date): number {
  return Math.floor((hasta.getTime() - new Date(desdeISO).getTime()) / 86_400_000);
}

export interface ResumenMes {
  cotizado: number;
  nCotizadas: number;
  /** Trabajo ACEPTADO que aún no se cobra. */
  porCobrar: number;
  nPorCobrar: number;
  /** Enviadas que esperan respuesta del cliente. */
  enEspera: number;
  nEnEspera: number;
}

export function resumenMes(cotizaciones: Basica[], ahora: Date): ResumenMes {
  const r: ResumenMes = { cotizado: 0, nCotizadas: 0, porCobrar: 0, nPorCobrar: 0, enEspera: 0, nEnEspera: 0 };
  for (const c of cotizaciones) {
    const f = new Date(c.fechaISO);
    if (f.getFullYear() === ahora.getFullYear() && f.getMonth() === ahora.getMonth()) {
      r.cotizado += c.total;
      r.nCotizadas++;
    }
    if (c.estado === 'aceptada') {
      r.porCobrar += c.total;
      r.nPorCobrar++;
    }
    if (c.estado === 'enviada') {
      r.enEspera += c.total;
      r.nEnEspera++;
    }
  }
  return r;
}

/** Último contacto con el cliente: el seguimiento más reciente o, si no hubo, el envío. */
export function ultimoContactoISO(c: Basica): string {
  const seguimientos = c.seguimientos ?? [];
  if (seguimientos.length) return seguimientos[seguimientos.length - 1].fechaISO;
  return c.fechasEstado?.enviada ?? c.fechaISO;
}

export function paraSeguirHoy<T extends Basica>(cotizaciones: T[], ahora: Date, dias = SEGUIMIENTO_DIAS): Array<{ cotizacion: T; dias: number }> {
  return cotizaciones
    .filter((c) => c.estado === 'enviada')
    .map((cotizacion) => ({ cotizacion, dias: diasEntre(ultimoContactoISO(cotizacion), ahora) }))
    .filter((x) => x.dias >= dias)
    .sort((a, b) => b.dias - a.dias);
}

export interface TotalesCliente {
  n: number;
  cotizado: number;
  /** Aceptado y aún sin cobrar. */
  porCobrar: number;
  cobrado: number;
}

export function totalesCliente(cotizaciones: Basica[]): TotalesCliente {
  const t: TotalesCliente = { n: cotizaciones.length, cotizado: 0, porCobrar: 0, cobrado: 0 };
  for (const c of cotizaciones) {
    t.cotizado += c.total;
    if (c.estado === 'cobrada') t.cobrado += c.total;
    else if (c.estado === 'aceptada') t.porCobrar += c.total;
  }
  return t;
}

export interface LogrosMes {
  /** Cobrado este mes (cotizaciones marcadas como cobradas en el mes en curso). */
  cobrado: number;
  nCobradas: number;
  /** De las cotizaciones creadas este mes, cuántas aceptó el cliente (aceptadas o ya cobradas). */
  nAceptadas: number;
  nCreadas: number;
  /** % de aceptación de las creadas este mes (0 si no hay). */
  tasaAceptacion: number;
}

function delMes(iso: string | undefined, ahora: Date): boolean {
  if (!iso) return false;
  const f = new Date(iso);
  return f.getFullYear() === ahora.getFullYear() && f.getMonth() === ahora.getMonth();
}

/** "Tu mes en la app": lo que la persona ya ganó usándola. Recordar el valor es la mejor defensa contra cancelar. */
export function logrosMes(cotizaciones: Basica[], ahora: Date): LogrosMes {
  const r: LogrosMes = { cobrado: 0, nCobradas: 0, nAceptadas: 0, nCreadas: 0, tasaAceptacion: 0 };
  for (const c of cotizaciones) {
    if (c.estado === 'cobrada' && delMes(c.fechasEstado?.cobrada ?? c.fechaISO, ahora)) {
      r.cobrado += c.total;
      r.nCobradas++;
    }
    if (delMes(c.fechaISO, ahora)) {
      r.nCreadas++;
      if (c.estado === 'aceptada' || c.estado === 'cobrada') r.nAceptadas++;
    }
  }
  r.tasaAceptacion = r.nCreadas ? Math.round((r.nAceptadas / r.nCreadas) * 100) : 0;
  return r;
}
