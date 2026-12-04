import { describe, expect, it } from 'vitest';
import { OFICIOS_ONBOARDING, preciosDelOficio, tipoDeTrabajo, tiposDeOficio } from '../trabajos';
import { calcularTotales } from '../calculos';

describe('catálogo de trabajos del onboarding', () => {
  it('cada oficio con botón tiene tres tipos de trabajo, con ids únicos y al menos dos conceptos', () => {
    for (const oficio of OFICIOS_ONBOARDING) {
      const tipos = tiposDeOficio(oficio);
      expect(tipos, oficio).toHaveLength(3);
      expect(new Set(tipos.map((t) => t.id)).size, `${oficio}: ids repetidos`).toBe(3);
      for (const t of tipos) {
        expect(t.conceptos.length, `${oficio} › ${t.nombre}`).toBeGreaterThanOrEqual(2);
        for (const c of t.conceptos) expect(c.precio, c.nombre).toBeGreaterThan(0);
      }
    }
  });

  it('un oficio escrito a mano usa los tipos genéricos', () => {
    expect(tiposDeOficio('Carpintero').map((t) => t.id)).toEqual(['visita', 'basico', 'a-medida']);
    expect(tiposDeOficio(null)).toHaveLength(3);
  });

  it('tipoDeTrabajo cae al primero si el id no existe', () => {
    expect(tipoDeTrabajo('Electricista', 'no-existe').id).toBe('instalacion');
    expect(tipoDeTrabajo('Electricista', 'tablero').nombre).toBe('Cambio de tablero');
  });

  it('la lista de precios del oficio no repite nombres, sin importar mayúsculas', () => {
    const precios = preciosDelOficio('Electricista');
    const nombres = precios.map((p) => p.nombre.toLowerCase());
    expect(new Set(nombres).size).toBe(nombres.length);
    expect(nombres).toContain('mano de obra');
  });

  it('la primera cotización de cada oficio tiene total positivo con impuesto calculado una sola vez', () => {
    for (const oficio of OFICIOS_ONBOARDING) {
      const tipo = tipoDeTrabajo(oficio, tiposDeOficio(oficio)[0].id);
      const totales = calcularTotales(tipo.conceptos.map((c) => ({ cantidad: 1, precio: c.precio })), 19, 'USD');
      const subtotal = tipo.conceptos.reduce((acc, c) => acc + c.precio, 0);
      expect(totales.subtotal).toBe(subtotal);
      expect(totales.total).toBe(subtotal + totales.impuesto);
      expect(totales.total).toBeGreaterThan(0);
    }
  });
});
