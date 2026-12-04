import { describe, expect, it } from 'vitest';
import { interpretarParte, normalizar, type PrecioRef } from '../parte-de-voz';

const LISTA: PrecioRef[] = [
  { id: 'toma', nombre: 'Cambio de tomacorriente', precio: 25000 },
  { id: 'breaker', nombre: 'Instalación de breaker', precio: 60000 },
  { id: 'tablero', nombre: 'Cambio de tablero', precio: 180000 },
  { id: 'tablero8', nombre: 'Tablero 8 circuitos', precio: 210000 },
  { id: 'visita', nombre: 'Visita y diagnóstico', precio: 30000 },
  { id: 'llave', nombre: 'Cambio de llave', precio: 35000 },
  { id: 'mo', nombre: 'Mano de obra', precio: 120000 },
];

const resumen = (t: string, lista = LISTA) =>
  interpretarParte(t, lista).items.map((i) => `${i.cantidad}×${i.precioId}`);

describe('normalizar', () => {
  it('quita tildes y conserva la longitud', () => {
    expect(normalizar('Instalación Ñandú')).toBe('instalacion nandu');
    expect(normalizar('Instalación').length).toBe('Instalación'.length);
  });
});

describe('interpretarParte', () => {
  it('entiende cantidades en palabras y plurales', () => {
    expect(resumen('dos tomacorrientes y un breaker')).toEqual(['2×toma', '1×breaker']);
  });

  it('entiende cantidades en cifras y verbos conjugados', () => {
    expect(resumen('Cambié 3 tomacorrientes e instalé 2 breakers')).toEqual(['3×toma', '2×breaker']);
  });

  it('usa los precios de la lista, nunca otros', () => {
    const r = interpretarParte('un breaker', LISTA);
    expect(r.items[0]).toMatchObject({ precioId: 'breaker', precioUnitario: 60000, cantidad: 1 });
  });

  it('reconoce sinónimos básicos (enchufe, disyuntor, grifo)', () => {
    expect(resumen('dos enchufes')).toEqual(['2×toma']);
    expect(resumen('un disyuntor')).toEqual(['1×breaker']);
    expect(resumen('cambio de grifo')).toEqual(['1×llave']);
  });

  it('tolera errores leves del dictado', () => {
    expect(resumen('un tomacorriente nuevo')).toEqual(['1×toma']);
    expect(resumen('instalacion de brecker')).toEqual(['1×breaker']);
  });

  it('no parte nombres de la lista que contienen "y"', () => {
    expect(resumen('visita y diagnóstico y dos tomacorrientes')).toEqual(['1×visita', '2×toma']);
  });

  it('entiende decenas compuestas', () => {
    expect(resumen('treinta y cinco tomacorrientes')).toEqual(['35×toma']);
  });

  it('un número del nombre del precio no se toma como cantidad', () => {
    expect(resumen('tablero 8 circuitos')).toEqual(['1×tablero8']);
    expect(resumen('dos tableros de 8 circuitos')).toEqual(['2×tablero8']);
  });

  it('reconoce mano de obra y su cantidad', () => {
    expect(resumen('un breaker con mano de obra')).toEqual(['1×breaker', '1×mo']);
    expect(resumen('dos horas de mano de obra')).toEqual(['2×mo']);
    expect(resumen('tres tomacorrientes y mano de obra')).toEqual(['3×toma', '1×mo']);
  });

  it('mano de obra sin precio en la lista se reporta, no se inventa', () => {
    const r = interpretarParte('un breaker y mano de obra', LISTA.filter((p) => p.id !== 'mo'));
    expect(r.items.map((i) => i.precioId)).toEqual(['breaker']);
    expect(r.noReconocidos).toEqual([
      expect.objectContaining({ texto: 'Mano de obra', motivo: 'sin-precio' }),
    ]);
  });

  it('lo no reconocido va aparte y no genera ítems', () => {
    const r = interpretarParte('dos tomacorrientes y una bomba de agua', LISTA);
    expect(r.items.map((i) => i.precioId)).toEqual(['toma']);
    expect(r.noReconocidos).toHaveLength(1);
    expect(r.noReconocidos[0]).toMatchObject({ texto: 'una bomba de agua', motivo: 'sin-coincidencia' });
  });

  it('un monto dicho no se confunde con cantidad', () => {
    expect(resumen('un breaker por cincuenta mil')).toEqual(['1×breaker']);
    expect(resumen('un breaker por cincuenta dólares')).toEqual(['1×breaker']);
  });

  it('marca como ambiguo cuando dos precios empatan, sin elegir por la persona', () => {
    const lista: PrecioRef[] = [
      { id: 'a', nombre: 'Cambio de breaker', precio: 40000 },
      { id: 'b', nombre: 'Instalación de breaker', precio: 60000 },
    ];
    const r = interpretarParte('un breaker', lista);
    expect(r.items).toEqual([]);
    expect(r.noReconocidos[0]).toMatchObject({ motivo: 'ambiguo', candidatos: ['a', 'b'] });
  });

  it('suma cantidades si el mismo ítem se dice dos veces', () => {
    expect(resumen('un breaker y otro breaker')).toEqual(['2×breaker']);
  });

  it('sugiere el cliente tras "para", sin tratarlo como ítem', () => {
    const r = interpretarParte('para doña Rosa, un breaker', LISTA);
    expect(r.clienteSugerido).toBe('doña Rosa');
    expect(r.noReconocidos).toEqual([]);
  });

  it('toma el cliente dicho al final con trato ("para doña Rosa")', () => {
    const r = interpretarParte('dos tomacorrientes y un breaker con mano de obra para doña Rosa', LISTA);
    expect(r.clienteSugerido).toBe('doña Rosa');
    expect(r.items.some((i) => /Sobró/.test(i.aviso ?? ''))).toBe(false);
  });

  it('no confunde "para la cocina" con un cliente', () => {
    const r = interpretarParte('un breaker para la cocina', LISTA);
    expect(r.clienteSugerido).toBeUndefined();
  });

  it('avisa cuando sobran palabras dichas', () => {
    const r = interpretarParte('cambio de tomacorriente gfci', LISTA);
    expect(r.items[0].aviso).toMatch(/gfci/);
  });

  it('texto vacío o sin lista no inventa nada', () => {
    expect(interpretarParte('', LISTA)).toEqual({ items: [], noReconocidos: [], clienteSugerido: undefined });
    const r = interpretarParte('un breaker', []);
    expect(r.items).toEqual([]);
    expect(r.noReconocidos).toHaveLength(1);
  });
});
