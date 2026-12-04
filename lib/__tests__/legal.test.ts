import { describe, expect, it } from 'vitest';
import { LEGAL, correoPublico, fechaLarga, pendientesLegal } from '../legal';
import { GARANTIA_DIAS, conexiones } from '../plantilla';

const conectado = { supabase: true, hotmart: true, resend: false };

describe('legal', () => {
  it('la plantilla sin completar declara sus pendientes', () => {
    const p = pendientesLegal();
    expect(p).toContain('operador.documento');
    expect(p.some((x) => x.startsWith('configurado'))).toBe(true);
  });
  it('el titular y el correo de soporte de ejemplo no bloquean el gate', () => {
    const p = pendientesLegal();
    expect(p).not.toContain('operador.razonSocial');
    expect(p).not.toContain('operador.correoSoporte');
    const lista = { ...LEGAL, configurado: true, cancelacionConfirmada: true, ciudadJurisdiccion: 'Bogotá', operador: { ...LEGAL.operador, documento: 'NIT 900.000.000-1', domicilio: 'Calle 1, Bogotá', telefono: '300 000 0000', correoPrivacidad: 'p@acme.co', sitio: 'https://acme.co' }, encargados: [{ nombre: 'Supabase', finalidad: 'Datos', ubicacion: 'Región elegida', activo: true }] };
    expect(lista.operador.razonSocial).toBe('MILLION BUSINESS DIGITAL');
    expect(lista.operador.correoSoporte).toBe('correo@correo.com');
    expect(pendientesLegal(lista as typeof LEGAL, conectado)).toEqual([]);
  });
  it('configurada y sin corchetes no tiene pendientes', () => {
    const lista = { ...LEGAL, configurado: true, cancelacionConfirmada: true, ciudadJurisdiccion: 'Bogotá', operador: { tipo: 'persona-natural' as const, telefono: '300 000 0000', razonSocial: 'Ana Pérez', documento: '900.000.000-1', domicilio: 'Calle 1, Bogotá', correoPrivacidad: 'p@acme.co', correoSoporte: 's@acme.co', sitio: 'https://acme.co' }, encargados: [{ nombre: 'Supabase', finalidad: 'Datos', ubicacion: 'Región elegida', activo: true }] };
    expect(pendientesLegal(lista as typeof LEGAL, conectado)).toEqual([]);
  });
  it('sin Supabase o Hotmart conectados la app sigue pendiente, aunque los documentos estén completos', () => {
    const lista = { ...LEGAL, configurado: true, cancelacionConfirmada: true, ciudadJurisdiccion: 'Bogotá', operador: { tipo: 'persona-natural' as const, telefono: '300 000 0000', razonSocial: 'Ana Pérez', documento: '900.000.000-1', domicilio: 'Calle 1, Bogotá', correoPrivacidad: 'p@acme.co', correoSoporte: 's@acme.co', sitio: 'https://acme.co' }, encargados: [{ nombre: 'Supabase', finalidad: 'Datos', ubicacion: 'Región elegida', activo: true }] };
    expect(pendientesLegal(lista as typeof LEGAL, { ...conectado, hotmart: false }).some((x) => x.startsWith('conexiones.hotmart'))).toBe(true);
    expect(pendientesLegal(lista as typeof LEGAL, { ...conectado, supabase: false }).some((x) => x.startsWith('conexiones.supabase'))).toBe(true);
  });
  it('el bloque conexiones nace con todo en false (demostración local)', () => {
    expect(conexiones).toEqual({ supabase: false, hotmart: false, resend: false });
  });
  it('sin ningún proveedor activo queda pendiente', () => {
    expect(pendientesLegal().some((x) => x.startsWith('encargados'))).toBe(true);
  });
  it('los placeholders visibles son los que pide la guía', () => {
    expect(LEGAL.operador.correoSoporte).toBe('correo@correo.com');
    expect(LEGAL.operador.correoPrivacidad).toBe('[COMPLETAR: correo de privacidad]');
  });
  it('plazos legales de la Ley 1581', () => {
    expect(LEGAL.plazoConsultaDias).toBe(10);
    expect(LEGAL.plazoReclamoDias).toBe(15);
  });
  it('formatea la vigencia', () => expect(fechaLarga('2026-10-10')).toMatch(/10 de octubre de 2026/));
  it('la garantía coincide con GARANTIA_DIAS (7 por defecto, igual que en Hotmart)', () => {
    expect(LEGAL.garantiaDias).toBe(GARANTIA_DIAS);
    expect(GARANTIA_DIAS).toBe(7);
  });
  it('el titular de ejemplo es una razón social (empresa)', () => expect(LEGAL.operador.tipo).toBe('empresa'));
  it('no muestra el correo de muestra ni uno entre corchetes al público', () => {
    expect(correoPublico('soporte@cotizaya.co')).toBeUndefined();
    expect(correoPublico('correo@correo.com')).toBeUndefined();
    expect(correoPublico('[Correo de soporte]')).toBeUndefined();
    expect(correoPublico(' ana@acme.co ')).toBe('ana@acme.co');
  });
});
