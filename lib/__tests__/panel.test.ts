import { describe, expect, it } from 'vitest';
import { logrosMes, paraSeguirHoy, resumenMes, totalesCliente } from '../panel';
import { mensajeSeguimiento, TONOS } from '../seguimiento';

const hoy = new Date('2026-10-10T12:00:00');
const q = (total: number, estado: 'enviada' | 'aceptada' | 'cobrada', fechaISO: string, extra = {}) => ({ total, estado, fechaISO, ...extra });

describe('panel', () => {
  const lista = [
    q(100, 'enviada', '2026-10-01T10:00:00'),
    q(200, 'aceptada', '2026-10-08T10:00:00'),
    q(400, 'cobrada', '2026-10-09T10:00:00'),
    q(800, 'enviada', '2026-09-20T10:00:00'),
  ];
  it('resume el mes, lo por cobrar (aceptado) y lo que espera respuesta', () => {
    expect(resumenMes(lista, hoy)).toEqual({
      cotizado: 700, nCotizadas: 3, porCobrar: 200, nPorCobrar: 1, enEspera: 900, nEnEspera: 2,
    });
  });
  it('lista para seguir solo enviadas con 2+ días, la más antigua primero', () => {
    const r = paraSeguirHoy(lista, hoy);
    expect(r.map((x) => x.cotizacion.total)).toEqual([800, 100]);
  });
  it('un seguimiento reciente la saca de la lista', () => {
    const conSeg = [q(100, 'enviada', '2026-10-01T10:00:00', { seguimientos: [{ fechaISO: '2026-10-10T08:00:00', tono: 'cordial' }] })];
    expect(paraSeguirHoy(conSeg, hoy)).toEqual([]);
  });
  it('totales por cliente', () => {
    expect(totalesCliente(lista)).toEqual({ n: 4, cotizado: 1500, porCobrar: 200, cobrado: 400 });
  });
});

describe('seguimiento', () => {
  it('arma los tres tonos con los datos', () => {
    for (const { id } of TONOS) {
      const m = mensajeSeguimiento(id, { cliente: 'Rosa', negocio: 'Marco', numero: 'COT-0001', total: '$ 10', vigenciaTexto: '1 nov' });
      expect(m).toContain('Rosa');
      expect(m).toContain('COT-0001');
    }
  });
});

describe('logrosMes()', () => {
  it('suma lo cobrado en el mes (por la fecha en que se marcó cobrada) y la tasa de aceptación de las creadas este mes', () => {
    const lista = [
      q(100, 'enviada', '2026-10-01T10:00:00'),
      q(200, 'aceptada', '2026-10-08T10:00:00'),
      q(400, 'cobrada', '2026-10-09T10:00:00', { fechasEstado: { cobrada: '2026-10-09T18:00:00' } }),
      // Creada en septiembre y cobrada en octubre: cuenta como cobrado de octubre, no como creada.
      q(300, 'cobrada', '2026-09-25T10:00:00', { fechasEstado: { cobrada: '2026-10-02T09:00:00' } }),
      // Cobrada en septiembre: no es de este mes.
      q(50, 'cobrada', '2026-09-01T10:00:00', { fechasEstado: { cobrada: '2026-09-03T09:00:00' } }),
    ];
    expect(logrosMes(lista, hoy)).toEqual({ cobrado: 700, nCobradas: 2, nAceptadas: 2, nCreadas: 3, tasaAceptacion: 67 });
  });
  it('sin cotizaciones del mes, todo en cero', () => {
    expect(logrosMes([], hoy)).toEqual({ cobrado: 0, nCobradas: 0, nAceptadas: 0, nCreadas: 0, tasaAceptacion: 0 });
  });
});
