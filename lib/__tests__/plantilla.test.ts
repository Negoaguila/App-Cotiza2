import { describe, expect, it } from 'vitest';
import { AHORRO_ANUAL, CORREO_DE_MUESTRA, GARANTIA_DIAS, MENSUAL_POR_ANO, PAISES, PLANES, PRUEBA_DIAS, paisDetectado, USD, ajustesDePais, correoDeNegocio, formatearMoneda, pagoNoDisponible, parsearMonto } from '../plantilla';
import { normalizarCupo, type DemoSession } from '../demoSession';

describe('USD()', () => {
  it('formatea con US$, coma decimal y dos decimales, sin depender del navegador', () => {
    expect(USD(12.99)).toBe('US$12,99');
    expect(USD(129.9)).toBe('US$129,90');
    expect(USD(1250)).toBe('US$1.250,00');
    expect(USD(0.5)).toBe('US$0,50');
  });
  it('el anual por mes (79,90 / 12 = 6,658) sale redondeado a US$6,66', () => {
    expect(USD(PLANES.anual.mes)).toBe('US$6,66');
  });
});

describe('precios de la plantilla en USD', () => {
  it('mensual US$7,99 y anual US$79,90 (diez mensualidades)', () => {
    expect(PLANES.mensual.mes).toBe(7.99);
    expect(PLANES.anual.ano).toBe(79.9);
  });
  it('los precios anual y mensual son coherentes', () => {
    expect(PLANES.anual.mes * 12).toBeCloseTo(PLANES.anual.ano, 10);
    expect(PLANES.anual.ano).toBeCloseTo(PLANES.mensual.mes * 10, 10);
    expect(PLANES.anual.mesesGratis).toBe(2);
    expect(PLANES.mensual.mes).toBeGreaterThan(PLANES.anual.mes);
    expect(PLANES.mensual.diaTope).toBeGreaterThanOrEqual(PLANES.mensual.mes / 30);
  });
  it('prueba de 8 días y garantía de 7 días', () => {
    expect(PRUEBA_DIAS).toBe(8);
    expect(GARANTIA_DIAS).toBe(7);
  });
  it('formatearMoneda muestra US$ con el locale del negocio', () => {
    expect(formatearMoneda(25000, { moneda: 'USD', locale: 'es-EC' })).toBe('US$25.000,00');
    expect(formatearMoneda(12.5, { moneda: 'USD', locale: 'es-CO' })).toBe('US$12,50');
  });
});

describe('pagos: un plan sin enlace de Hotmart no se concede en producción', () => {
  const solo = { anual: 'https://pay.hotmart.com/a', mensual: '' };
  it('con un solo enlace, el plan sin enlace queda bloqueado en producción', () => {
    expect(pagoNoDisponible('mensual', true, solo)).toBe(true);
    expect(pagoNoDisponible('anual', true, { anual: '', mensual: 'https://pay.hotmart.com/m' })).toBe(true);
  });
  it('con los dos enlaces, ninguno queda bloqueado', () => {
    expect(pagoNoDisponible('anual', true, { anual: 'x', mensual: 'y' })).toBe(false);
    expect(pagoNoDisponible('mensual', true, { anual: 'x', mensual: 'y' })).toBe(false);
  });
  it('fuera de producción sigue el modo demostración', () => {
    expect(pagoNoDisponible('mensual', false, solo)).toBe(false);
  });
});

describe('correo de contacto de la cotización', () => {
  it('de fábrica sale el correo de muestra hasta que el alumno lo cambie', () => {
    expect(ajustesDePais('CO').correoNegocio).toBe(CORREO_DE_MUESTRA);
    expect(correoDeNegocio(ajustesDePais('CO'))).toBe('correo@correo.com');
  });
  it('la moneda es USD en todos los países; el país conserva su impuesto y prefijo', () => {
    for (const p of PAISES) expect(ajustesDePais(p.codigo).moneda, p.codigo).toBe('USD');
    expect(ajustesDePais('CO').impuestoTasa).toBe(19);
    expect(ajustesDePais('CO').prefijoTelefono).toBe('57');
  });
  it('vacío no sale ninguno y el escrito por el negocio sale sin espacios', () => {
    expect(correoDeNegocio({ correoNegocio: '' })).toBeUndefined();
    expect(correoDeNegocio({ correoNegocio: ' ana@taller.co ' })).toBe('ana@taller.co');
  });
});

describe('parsearMonto en USD', () => {
  it('un decimal en USD se conserva en centavos', () => expect(parsearMonto('12,5', 'USD')).toBe(12.5));
});

describe('sesión: cupo', () => {
  const s: DemoSession = { email: 'a@b.co', oficio: '', negocio: '', onboardingCompleto: true, plan: 'anual', cotizacionesEsteMes: 2, mesCupo: '2020-01' };
  it('conserva el plan al reiniciar el cupo de otro mes', () => {
    const r = normalizarCupo(s, new Date(2026, 9, 1));
    expect(r.plan).toBe('anual');
    expect(r.cotizacionesEsteMes).toBe(0);
  });
});

describe('ahorro del plan anual', () => {
  it('12 mensualidades cuestan US$95,88 y el anual ahorra US$15,98 (los 2 meses gratis)', () => {
    expect(USD(MENSUAL_POR_ANO)).toBe('US$95,88');
    expect(USD(AHORRO_ANUAL)).toBe('US$15,98');
    expect(AHORRO_ANUAL).toBeCloseTo(PLANES.mensual.mes * PLANES.anual.mesesGratis, 10);
  });
});

describe('paisDetectado()', () => {
  it('reconoce el país por la zona horaria', () => {
    expect(paisDetectado('America/Mexico_City')).toBe('MX');
    expect(paisDetectado('America/Tijuana')).toBe('MX');
    expect(paisDetectado('America/Argentina/Buenos_Aires')).toBe('AR');
    expect(paisDetectado('America/La_Paz')).toBe('BO');
    expect(paisDetectado('America/Santo_Domingo')).toBe('DO');
  });
  it('si la zona no es de Latinoamérica, usa la región del idioma', () => {
    expect(paisDetectado('Europe/Madrid', 'es-PE')).toBe('PE');
    expect(paisDetectado(undefined, 'es-uy')).toBe('UY');
  });
  it('sin pistas válidas, vuelve al país por defecto', () => {
    expect(paisDetectado('Europe/Madrid', 'es-ES')).toBe('CO');
    expect(paisDetectado()).toBe('CO');
  });
  it('cada país de PAISES se reconoce por la región de su idioma', () => {
    for (const p of PAISES) expect(paisDetectado(undefined, `es-${p.codigo}`), p.codigo).toBe(p.codigo);
  });
});
