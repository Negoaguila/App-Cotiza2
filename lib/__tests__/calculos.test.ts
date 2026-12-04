import { describe, expect, it } from 'vitest';
import { calcularTotales } from '../calculos';
import { enlaceWhatsApp, formatearMoneda, formatearNumeroCotizacion } from '../plantilla';

describe('calcularTotales', () => {
  const lineas = [
    { cantidad: 2, precio: 25000 },
    { cantidad: 1, precio: 60000 },
  ];
  it('suma subtotal, impuesto y total', () => {
    expect(calcularTotales(lineas, 19, 'USD')).toEqual({ subtotal: 110000, impuestoTasa: 19, impuesto: 20900, total: 130900 });
  });
  it('permite impuesto 0', () => {
    expect(calcularTotales(lineas, 0, 'USD').total).toBe(110000);
  });
  it('acota tasas inválidas', () => {
    expect(calcularTotales(lineas, -5, 'USD').impuestoTasa).toBe(0);
    expect(calcularTotales(lineas, Number.NaN, 'USD').impuesto).toBe(0);
  });
  it('redondea a centavos (dos decimales en USD)', () => {
    expect(calcularTotales([{ cantidad: 1, precio: 10.55 }], 16, 'USD').impuesto).toBe(1.69);
    expect(calcularTotales([{ cantidad: 1, precio: 1001 }], 19, 'USD').impuesto).toBe(190.19);
  });
});

describe('plantilla', () => {

  it('numera con ceros', () => {
    expect(formatearNumeroCotizacion(1)).toBe('COT-0001');
    expect(formatearNumeroCotizacion(12345)).toBe('COT-12345');
  });
  it('formatea con la moneda configurada, con centavos', () => {
    expect(formatearMoneda(25000, { moneda: 'USD', locale: 'es-CO' })).toBe('US$25.000,00');
  });
  it('arma el enlace de WhatsApp con el prefijo configurado', () => {
    expect(enlaceWhatsApp('300 123 4567', 'hola', '57')).toBe('https://wa.me/573001234567?text=hola');
    expect(enlaceWhatsApp('300 123 4567', 'hola', '52')).toBe('https://wa.me/523001234567?text=hola');
    expect(enlaceWhatsApp('+593 99 123 4567', 'hola', '57')).toBe('https://wa.me/593991234567?text=hola');
    expect(enlaceWhatsApp('573001234567', 'hola', '57')).toBe('https://wa.me/573001234567?text=hola');
  });
  it('descarta extensiones del teléfono', () => {
    expect(enlaceWhatsApp('300 123 4567 ext 2', 'hola', '57')).toBe('https://wa.me/573001234567?text=hola');
  });
  it('sin teléfono abre WhatsApp sin destinatario', () => {
    expect(enlaceWhatsApp(undefined, 'hola', '57')).toBe('https://wa.me/?text=hola');
  });
});
