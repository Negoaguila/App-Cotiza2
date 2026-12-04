import { describe, expect, it } from 'vitest';
import { parsearMonto, textoSobre } from '../plantilla';
import { interpretarParte } from '../parte-de-voz';

describe('parsearMonto', () => {
  it('miles con punto o coma (USD)', () => {
    expect(parsearMonto('45.000', 'USD')).toBe(45000);
    expect(parsearMonto('45,000', 'USD')).toBe(45000);
    expect(parsearMonto('$ 1.250.000', 'USD')).toBe(1250000);
    expect(parsearMonto('45000', 'USD')).toBe(45000);
  });
  it('decimales en monedas con centavos', () => {
    expect(parsearMonto('12,5', 'USD')).toBe(12.5);
    expect(parsearMonto('12.50', 'USD')).toBe(12.5);
    expect(parsearMonto('1.234,56', 'USD')).toBe(1234.56);
    expect(parsearMonto('1,234.56', 'USD')).toBe(1234.56);
  });
  it('rechaza lo que no es monto', () => {
    expect(parsearMonto('abc', 'USD')).toBeNull();
    expect(parsearMonto('', 'USD')).toBeNull();
  });
});

describe('textoSobre', () => {
  it('tinta sobre el naranja de la marca y blanco sobre colores oscuros', () => {
    expect(textoSobre('#E8590C')).toBe('#1b1713');
    expect(textoSobre('#1C64C8')).toBe('#ffffff');
    expect(textoSobre('#3B4651')).toBe('#ffffff');
  });
});

describe('cantidades compuestas', () => {
  const lista = [{ id: 'a', nombre: 'Cambio de tomacorriente', precio: 25000 }];
  it('docenas', () => {
    expect(interpretarParte('una docena de tomacorrientes', lista).items[0].cantidad).toBe(12);
    expect(interpretarParte('dos docenas de tomacorrientes', lista).items[0].cantidad).toBe(24);
  });
  it('media docena y centenas', () => {
    expect(interpretarParte('media docena de tomacorrientes', lista).items[0].cantidad).toBe(6);
    expect(interpretarParte('doscientos cincuenta tomacorrientes', lista).items[0].cantidad).toBe(250);
    expect(interpretarParte('quinientos tomacorrientes', lista).items[0].cantidad).toBe(500);
    expect(interpretarParte('ciento treinta y cinco tomacorrientes', lista).items[0].cantidad).toBe(135);
  });
  it('ciento + unidad', () => {
    expect(interpretarParte('ciento veinte tomacorrientes', lista).items[0].cantidad).toBe(120);
  });
});
