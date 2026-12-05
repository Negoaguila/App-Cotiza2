// PDF de la cotización, creado EN EL TELÉFONO (sin servidor y sin librerías): se dibuja el documento
// en un <canvas>, se guarda como JPEG y se envuelve en un PDF de una página. Así se puede mandar
// como archivo por WhatsApp con el menú de compartir del teléfono, sin descargar y adjuntar a mano.
// `pdfDesdeJpeg` es puro y está probado; el dibujo necesita el navegador.

import type { Cotizacion } from './appData';
import { NOMBRE_APP, PIE_HECHA_CON, formatearMoneda, textoSobre, type Ajustes } from './plantilla';

/** Ancho del documento en píxeles (A4 a 150 ppp) y en puntos PDF (A4). */
const ANCHO_PX = 1240;
const ANCHO_PT = 595.28;
const ALTO_A4_PX = Math.round((ANCHO_PX * 841.89) / ANCHO_PT);

const enc = new TextEncoder();

/** Envuelve un JPEG en un PDF de una página del mismo tamaño proporcional. Devuelve los bytes del PDF. */
export function pdfDesdeJpeg(jpeg: Uint8Array, anchoPx: number, altoPx: number, anchoPt = ANCHO_PT): Uint8Array {
  const altoPt = (anchoPt * altoPx) / anchoPx;
  const w = anchoPt.toFixed(2);
  const h = altoPt.toFixed(2);
  const contenido = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
  const partes: Uint8Array[] = [];
  const offsets: number[] = [];
  let largo = 0;
  const poner = (p: Uint8Array | string) => {
    const b = typeof p === 'string' ? enc.encode(p) : p;
    partes.push(b);
    largo += b.length;
  };
  const objeto = (n: number, cuerpo: string) => {
    offsets[n] = largo;
    poner(`${n} 0 obj\n${cuerpo}\nendobj\n`);
  };

  poner('%PDF-1.4\n%âãÏÓ\n');
  objeto(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objeto(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  objeto(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4] = largo;
  poner(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${anchoPx} /Height ${altoPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  poner(jpeg);
  poner('\nendstream\nendobj\n');
  objeto(5, `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`);
  objeto(6, `<< /Producer (${NOMBRE_APP}) >>`);

  const inicioXref = largo;
  let xref = 'xref\n0 7\n0000000000 65535 f \n';
  for (let n = 1; n <= 6; n++) xref += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  poner(`${xref}trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`);

  const salida = new Uint8Array(largo);
  let i = 0;
  for (const p of partes) {
    salida.set(p, i);
    i += p.length;
  }
  return salida;
}

export interface DatosPdf {
  cotizacion: Pick<
    Cotizacion,
    'numero' | 'clienteNombre' | 'items' | 'subtotal' | 'impuestoNombre' | 'impuestoTasa' | 'impuesto' | 'total' | 'moneda' | 'notas' | 'vigenciaISO' | 'fechaISO'
  >;
  negocio: string;
  oficio?: string;
  correo?: string;
  clienteTelefono?: string;
  ajustes: Pick<Ajustes, 'logo' | 'colorMarca' | 'telefonoNegocio' | 'terminos' | 'locale'>;
}

/** Nombre de archivo legible y seguro: "COT-0001-plomeria-ruiz.pdf". */
export function nombreArchivoPdf(numero: string, negocio: string): string {
  const limpio = negocio
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${numero}${limpio ? `-${limpio}` : ''}.pdf`;
}

const TINTA = '#1b1713';
const GRIS = '#5a5148';
const LINEA = '#e2d9cc';
const FONDO_TABLA = '#f6f1e9';

function mezclarConNegro(hex: string, proporcion: number): string {
  const h = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * proporcion));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function partirTexto(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const lineas: string[] = [];
  for (const parrafo of texto.split('\n')) {
    let actual = '';
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (ctx.measureText(prueba).width <= ancho || !actual) actual = prueba;
      else {
        lineas.push(actual);
        actual = palabra;
      }
    }
    lineas.push(actual);
  }
  return lineas;
}

function cargarImagen(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolver) => {
    const img = new Image();
    img.onload = () => resolver(img);
    img.onerror = () => resolver(null);
    img.src = src;
  });
}

/** Dibuja la cotización y devuelve el PDF listo para compartir o descargar. Solo en el navegador. */
export async function crearPdfCotizacion(d: DatosPdf): Promise<Blob> {
  const estilo = getComputedStyle(document.body);
  const display = estilo.getPropertyValue('--font-display').trim() || 'sans-serif';
  const cuerpo = estilo.getPropertyValue('--font-body').trim() || 'sans-serif';
  await Promise.all(
    [`800 40px ${display}`, `700 40px ${display}`, `400 24px ${cuerpo}`, `600 24px ${cuerpo}`, `700 24px ${cuerpo}`].map((f) =>
      document.fonts.load(f).catch(() => []),
    ),
  );
  const logo = d.ajustes.logo ? await cargarImagen(d.ajustes.logo) : null;

  const c = d.cotizacion;
  const marca = /^#[0-9a-f]{6}$/i.test(d.ajustes.colorMarca) ? d.ajustes.colorMarca : '#e8590c';
  const marcaOscura = mezclarConNegro(marca, 0.72);
  const dinero = (v: number) => formatearMoneda(v, { moneda: c.moneda, locale: d.ajustes.locale });
  const fecha = (iso: string) => new Date(iso).toLocaleDateString(d.ajustes.locale, { day: 'numeric', month: 'long', year: 'numeric' });
  const M = 90; // margen
  const anchoUtil = ANCHO_PX - M * 2;
  const COL_CANT = M + anchoUtil * 0.58;
  const COL_PRECIO = M + anchoUtil * 0.79;

  // Se dibuja dos veces: la primera solo mide el alto; la segunda, en un lienzo de ese alto (mínimo A4).
  const dibujar = (ctx: CanvasRenderingContext2D, pintar: boolean): number => {
    const texto = (t: string, x: number, y: number, fuente: string, color: string, alinear: CanvasTextAlign = 'left') => {
      ctx.font = fuente;
      if (!pintar) return;
      ctx.fillStyle = color;
      ctx.textAlign = alinear;
      ctx.fillText(t, x, y);
    };
    const rect = (x: number, y: number, w: number, h: number, color: string) => {
      if (!pintar) return;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    ctx.textBaseline = 'alphabetic';

    rect(0, 0, ANCHO_PX, 18, marca);
    let y = 110;

    // Encabezado: logo + negocio a la izquierda; número a la derecha.
    let xNegocio = M;
    if (logo && logo.width && logo.height) {
      // El logo cabe en una caja de 220 × 110 px sin deformarse.
      const escala = Math.min(220 / logo.width, 110 / logo.height);
      const ancho = logo.width * escala;
      if (pintar) ctx.drawImage(logo, M, y - 72, ancho, logo.height * escala);
      xNegocio = M + ancho + 28;
    }
    ctx.font = `800 52px ${display}`;
    const lineasNegocio = partirTexto(ctx, d.negocio.toUpperCase(), COL_PRECIO - xNegocio - 20).slice(0, 2);
    lineasNegocio.forEach((l, i) => texto(l, xNegocio, y + i * 54, `800 52px ${display}`, TINTA));
    const contacto = [d.oficio, d.ajustes.telefonoNegocio, d.correo].filter(Boolean).join(' · ');
    const yContacto = y + (lineasNegocio.length - 1) * 54 + 40;
    if (contacto) texto(contacto, xNegocio, yContacto, `400 24px ${cuerpo}`, GRIS);
    texto('COTIZACIÓN', ANCHO_PX - M, y - 30, `700 24px ${cuerpo}`, marcaOscura, 'right');
    texto(c.numero, ANCHO_PX - M, y + 26, `800 56px ${display}`, TINTA, 'right');
    y = Math.max(yContacto, y + 40, logo ? y + 60 : 0) + 50;
    rect(M, y, anchoUtil, 2, LINEA);
    y += 60;

    // Para / Fecha
    texto('PARA', M, y, `700 22px ${cuerpo}`, GRIS);
    texto('FECHA', ANCHO_PX - M, y, `700 22px ${cuerpo}`, GRIS, 'right');
    y += 42;
    texto(c.clienteNombre, M, y, `700 32px ${cuerpo}`, TINTA);
    texto(fecha(c.fechaISO), ANCHO_PX - M, y, `600 28px ${cuerpo}`, TINTA, 'right');
    y += 38;
    if (d.clienteTelefono) texto(d.clienteTelefono, M, y, `400 24px ${cuerpo}`, GRIS);
    texto(`Válida hasta el ${fecha(c.vigenciaISO)}`, ANCHO_PX - M, y, `400 24px ${cuerpo}`, GRIS, 'right');
    y += 60;

    // Tabla
    rect(M, y, anchoUtil, 58, FONDO_TABLA);
    texto('DESCRIPCIÓN', M + 20, y + 37, `700 22px ${cuerpo}`, GRIS);
    texto('CANT.', COL_CANT + 40, y + 37, `700 22px ${cuerpo}`, GRIS, 'right');
    texto('PRECIO', COL_PRECIO + 40, y + 37, `700 22px ${cuerpo}`, GRIS, 'right');
    texto('IMPORTE', ANCHO_PX - M - 20, y + 37, `700 22px ${cuerpo}`, GRIS, 'right');
    y += 58;
    for (const it of c.items) {
      ctx.font = `400 28px ${cuerpo}`;
      const lineas = partirTexto(ctx, it.nombre, COL_CANT - M - 80);
      const altoFila = 30 + lineas.length * 36;
      lineas.forEach((l, i) => texto(l, M + 20, y + 46 + i * 36, `400 28px ${cuerpo}`, TINTA));
      texto(String(it.cantidad), COL_CANT + 40, y + 46, `400 28px ${cuerpo}`, TINTA, 'right');
      texto(dinero(it.precio), COL_PRECIO + 40, y + 46, `400 28px ${cuerpo}`, GRIS, 'right');
      texto(dinero(it.cantidad * it.precio), ANCHO_PX - M - 20, y + 46, `700 28px ${cuerpo}`, TINTA, 'right');
      y += altoFila;
      rect(M, y, anchoUtil, 2, LINEA);
    }
    y += 30;

    // Totales
    const xEtiqueta = COL_CANT - 20;
    if (c.impuestoTasa > 0) {
      y += 30;
      texto('Subtotal', xEtiqueta, y, `400 28px ${cuerpo}`, GRIS);
      texto(dinero(c.subtotal), ANCHO_PX - M - 20, y, `600 28px ${cuerpo}`, TINTA, 'right');
      y += 44;
      texto(`${c.impuestoNombre} (${c.impuestoTasa}%)`, xEtiqueta, y, `400 28px ${cuerpo}`, GRIS);
      texto(dinero(c.impuesto), ANCHO_PX - M - 20, y, `600 28px ${cuerpo}`, TINTA, 'right');
      y += 30;
    }
    y += 20;
    rect(xEtiqueta - 30, y, ANCHO_PX - M - (xEtiqueta - 30), 84, marca);
    const sobre = textoSobre(marca);
    texto('TOTAL', xEtiqueta, y + 55, `800 34px ${display}`, sobre);
    texto(dinero(c.total), ANCHO_PX - M - 20, y + 58, `800 46px ${display}`, sobre, 'right');
    y += 84 + 70;

    if (c.notas) {
      texto('NOTAS', M, y, `700 22px ${cuerpo}`, GRIS);
      y += 40;
      ctx.font = `400 26px ${cuerpo}`;
      for (const l of partirTexto(ctx, c.notas, anchoUtil)) {
        texto(l, M, y, `400 26px ${cuerpo}`, TINTA);
        y += 36;
      }
      y += 30;
    }
    if (d.ajustes.terminos) {
      ctx.font = `400 20px ${cuerpo}`;
      for (const l of partirTexto(ctx, d.ajustes.terminos, anchoUtil)) {
        texto(l, M, y, `400 20px ${cuerpo}`, GRIS);
        y += 28;
      }
    }
    if (PIE_HECHA_CON.activo) {
      y += 30;
      texto(PIE_HECHA_CON.texto || NOMBRE_APP, ANCHO_PX / 2, y, `400 20px ${cuerpo}`, GRIS, 'center');
    }
    return y + M;
  };

  const medidor = document.createElement('canvas').getContext('2d');
  if (!medidor) throw new Error('Este navegador no puede crear el PDF.');
  const alto = Math.max(ALTO_A4_PX, Math.ceil(dibujar(medidor, false)));
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO_PX;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('Este navegador no puede crear el PDF.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, ANCHO_PX, alto);
  dibujar(ctx, true);

  const jpeg = await new Promise<Blob>((resolver, rechazar) =>
    lienzo.toBlob((b) => (b ? resolver(b) : rechazar(new Error('No se pudo crear la imagen del PDF.'))), 'image/jpeg', 0.92),
  );
  const bytes = pdfDesdeJpeg(new Uint8Array(await jpeg.arrayBuffer()), ANCHO_PX, alto);
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
