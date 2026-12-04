// Totales de una cotización: subtotal, impuesto simple (una sola tasa, sin
// reglas tributarias) y total. Puro y probado; las pantallas solo lo muestran.

import { redondear } from './plantilla';

export interface LineaCalculo {
  cantidad: number;
  precio: number;
}

export interface Totales {
  subtotal: number;
  impuestoTasa: number;
  impuesto: number;
  total: number;
}

export function calcularTotales(lineas: LineaCalculo[], tasa: number, moneda: string): Totales {
  const tasaSegura = Number.isFinite(tasa) ? Math.min(Math.max(tasa, 0), 100) : 0;
  const subtotal = redondear(
    lineas.reduce((acc, l) => acc + Math.max(0, l.cantidad) * Math.max(0, l.precio), 0),
    moneda,
  );
  const impuesto = redondear((subtotal * tasaSegura) / 100, moneda);
  return { subtotal, impuestoTasa: tasaSegura, impuesto, total: redondear(subtotal + impuesto, moneda) };
}

export function sumarDias(iso: string, dias: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + dias);
  return d.toISOString();
}
