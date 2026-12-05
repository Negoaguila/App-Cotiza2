// Páginas de venta por oficio (/electricistas, /plomeros, /pintores): el mismo kit de la landing con
// textos y ejemplos del oficio, para anuncios. Los trabajos y precios salen de lib/trabajos.ts (los mismos
// que la app deja al entrar), así la página nunca muestra un ejemplo que la app no tenga.

import type { Metadata } from 'next';
import { NOMBRE_APP } from './plantilla';
import { tipoDeTrabajo, type TipoTrabajo } from './trabajos';

export interface OficioVenta {
  /** Ruta sin barra: "electricistas". */
  slug: string;
  /** Oficio tal como lo usa la app (onboarding y lib/trabajos.ts). */
  oficio: 'Electricista' | 'Plomero' | 'Pintor';
  /** Línea encima del H1. */
  paraQuien: string;
  /** H1 marcado (máx 8-10 palabras). */
  h1Marked: string;
  /** Subtítulo marcado: máx 14 palabras (el héroe corta lo que pase de ahí). */
  subtitleMarked: string;
  /** Las 4 escenas del problema, con palabras del oficio. */
  escenas: [string, string, string, string];
  /** Título y descripción para buscadores y para compartir el enlace. */
  titulo: string;
  descripcion: string;
  /** Trabajo de ejemplo (id de lib/trabajos.ts) que se ve en la página y en las capturas. */
  tipoEjemplo: string;
}

export const OFICIOS_VENTA: OficioVenta[] = [
  {
    slug: 'electricistas',
    oficio: 'Electricista',
    paraQuien: 'Para electricistas que cotizan en la obra',
    h1Marked: 'Cotiza el tablero [acento]antes de irte.[/acento]',
    subtitleMarked: 'Dicta «tablero de 8 circuitos, disyuntor doble». La app cotiza con [b]tus precios.[/b]',
    escenas: [
      'Revisas el tablero y piensas: «la cotizo después».',
      'Mandas un texto suelto. Otro electricista manda un PDF con logo.',
      'El cliente no contesta y se te olvida seguirlo.',
      '¿Cuánto cobraste por el último breaker? Calculas el precio otra vez.',
    ],
    titulo: 'Cotizaciones para electricistas',
    descripcion: 'Dicta el trabajo eléctrico y manda por WhatsApp una cotización en PDF con tu marca y tus precios, antes de irte de la obra.',
    tipoEjemplo: 'tablero',
  },
  {
    slug: 'plomeros',
    oficio: 'Plomero',
    paraQuien: 'Para plomeros que cotizan en la obra',
    h1Marked: 'Cotiza el arreglo [acento]antes de irte.[/acento]',
    subtitleMarked: 'Dicta «destape de tubería y mano de obra». La app cotiza con [b]tus precios.[/b]',
    escenas: [
      'Destapas la tubería y te preguntan cuánto es. Calculas de memoria.',
      'Mandas un texto suelto. Otro plomero manda un PDF con logo.',
      'El cliente no contesta y se te olvida seguirlo.',
      '¿Cuánto cobraste por el último sanitario? Calculas el precio otra vez.',
    ],
    titulo: 'Cotizaciones para plomeros',
    descripcion: 'Dicta el trabajo de plomería y manda por WhatsApp una cotización en PDF con tu marca y tus precios, antes de irte de la obra.',
    tipoEjemplo: 'destape',
  },
  {
    slug: 'pintores',
    oficio: 'Pintor',
    paraQuien: 'Para pintores que cotizan en la obra',
    h1Marked: 'Cotiza la pintura [acento]antes de irte.[/acento]',
    subtitleMarked: 'Dicta «resanes y pintura de habitación». La app cotiza con [b]tus precios.[/b]',
    escenas: [
      'Mides las paredes y prometes mandar el precio en la noche.',
      'Mandas un texto suelto. Otro pintor manda un PDF con logo.',
      'El cliente no contesta y se te olvida seguirlo.',
      '¿Cuánto cobraste por la última fachada? Calculas el precio otra vez.',
    ],
    titulo: 'Cotizaciones para pintores',
    descripcion: 'Dicta el trabajo de pintura y manda por WhatsApp una cotización en PDF con tu marca y tus precios, antes de irte de la obra.',
    tipoEjemplo: 'habitacion',
  },
];

export function oficioVenta(slug: string): OficioVenta {
  const o = OFICIOS_VENTA.find((x) => x.slug === slug);
  if (!o) throw new Error(`Oficio de venta desconocido: ${slug}`);
  return o;
}

/** El trabajo de ejemplo del oficio, con su total (sin impuesto), tal como lo trae la app. */
export function ejemploDeOficio(o: Pick<OficioVenta, 'oficio' | 'tipoEjemplo'>): TipoTrabajo & { total: number } {
  const tipo = tipoDeTrabajo(o.oficio, o.tipoEjemplo);
  return { ...tipo, total: tipo.conceptos.reduce((acc, c) => acc + c.precio, 0) };
}

/** Título, descripción y enlace canónico de la página del oficio (buscadores y vista previa al compartir). */
export function metadatosDeOficio(slug: string): Metadata {
  const o = oficioVenta(slug);
  const titulo = `${o.titulo} | ${NOMBRE_APP}`;
  return {
    title: titulo,
    description: o.descripcion,
    alternates: { canonical: `/${o.slug}` },
    openGraph: { title: titulo, description: o.descripcion, url: `/${o.slug}` },
    twitter: { title: titulo, description: o.descripcion },
  };
}
