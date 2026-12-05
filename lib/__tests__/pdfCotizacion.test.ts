import { describe, expect, it } from 'vitest';
import { nombreArchivoPdf, pdfDesdeJpeg } from '../pdfCotizacion';

const texto = (b: Uint8Array) => new TextDecoder('latin1').decode(b);

describe('pdfDesdeJpeg()', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 0xff, 0xd9]);
  const pdf = pdfDesdeJpeg(jpeg, 1240, 2480);
  const t = texto(pdf);

  it('es un PDF de una página con la imagen JPEG adentro', () => {
    expect(t.startsWith('%PDF-1.4')).toBe(true);
    expect(t.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(t).toContain('/Count 1');
    expect(t).toContain('/Width 1240 /Height 2480');
    expect(t).toContain('/Filter /DCTDecode /Length 10');
  });

  it('la página conserva la proporción de la imagen (ancho A4)', () => {
    expect(t).toContain('/MediaBox [0 0 595.28 1190.56]');
  });

  it('la tabla xref apunta al inicio exacto de cada objeto', () => {
    const inicioXref = Number(t.match(/startxref\n(\d+)/)![1]);
    expect(t.slice(inicioXref, inicioXref + 4)).toBe('xref');
    const offsets = [...t.slice(inicioXref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    expect(offsets).toHaveLength(6);
    offsets.forEach((o, i) => expect(t.slice(o, o + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`));
  });
});

describe('nombreArchivoPdf()', () => {
  it('usa el número y el negocio sin tildes ni símbolos', () => {
    expect(nombreArchivoPdf('COT-0001', 'Plomería Ruiz & Hijos')).toBe('COT-0001-plomeria-ruiz-hijos.pdf');
    expect(nombreArchivoPdf('COT-0002', '')).toBe('COT-0002.pdf');
  });
});
