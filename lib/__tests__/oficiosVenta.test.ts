import { describe, expect, it } from 'vitest';
import { OFICIOS_VENTA, ejemploDeOficio, metadatosDeOficio, oficioVenta } from '../oficiosVenta';
import { OFICIOS_ONBOARDING, tiposDeOficio } from '../trabajos';

describe('páginas por oficio', () => {
  it('hay una por cada oficio del onboarding, con ruta única', () => {
    expect(OFICIOS_VENTA.map((o) => o.oficio).sort()).toEqual([...OFICIOS_ONBOARDING].sort());
    expect(new Set(OFICIOS_VENTA.map((o) => o.slug)).size).toBe(OFICIOS_VENTA.length);
  });

  it('el trabajo de ejemplo existe de verdad en la app (no cae en otro por defecto)', () => {
    for (const o of OFICIOS_VENTA) {
      expect(tiposDeOficio(o.oficio).map((t) => t.id), o.slug).toContain(o.tipoEjemplo);
    }
  });

  it('el total del ejemplo es la suma de sus conceptos', () => {
    const e = ejemploDeOficio(oficioVenta('electricistas'));
    expect(e.nombre).toBe('Cambio de tablero');
    expect(e.total).toBe(125);
  });

  it('cada página trae 4 escenas y título propio para buscadores', () => {
    for (const o of OFICIOS_VENTA) {
      expect(o.escenas).toHaveLength(4);
      // El héroe corta el subtítulo pasadas 14 palabras: debe caber entero.
      expect(o.subtitleMarked.replace(/\[\/?\w+\]/g, '').split(/\s+/).filter(Boolean).length, o.slug).toBeLessThanOrEqual(14);
      const m = metadatosDeOficio(o.slug);
      expect(m.title).toContain(o.titulo);
      expect(m.alternates?.canonical).toBe(`/${o.slug}`);
    }
  });

  it('un oficio desconocido falla en vez de mostrar una página vacía', () => {
    expect(() => oficioVenta('carpinteros')).toThrow();
  });
});
