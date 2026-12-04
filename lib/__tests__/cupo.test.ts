import { describe, expect, it } from 'vitest';
import { mesDe, normalizarCupo, type DemoSession } from '../demoSession';

const base: DemoSession = { email: 'a@b.co', oficio: '', negocio: '', onboardingCompleto: true, plan: 'gratis', cotizacionesEsteMes: 3 };

describe('cupo mensual', () => {
  it('mes con formato YYYY-MM', () => expect(mesDe(new Date(2026, 9, 9))).toBe('2026-10'));
  it('al cambiar de mes el contador vuelve a 0', () => {
    const r = normalizarCupo({ ...base, mesCupo: '2026-09' }, new Date(2026, 9, 1));
    expect(r.cotizacionesEsteMes).toBe(0);
    expect(r.mesCupo).toBe('2026-10');
  });
  it('en el mismo mes se conserva', () => {
    const s = { ...base, mesCupo: '2026-10' };
    expect(normalizarCupo(s, new Date(2026, 9, 30))).toBe(s);
  });
  it('sesión antigua sin mes se toma como del mes actual', () => {
    const r = normalizarCupo(base, new Date(2026, 9, 9));
    expect(r.cotizacionesEsteMes).toBe(3);
    expect(r.mesCupo).toBe('2026-10');
  });
});
