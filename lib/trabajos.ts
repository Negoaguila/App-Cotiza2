// Trabajos de EJEMPLO por oficio: el onboarding los usa para armar la primera cotización y para
// dejar una lista de precios inicial. Son precios de muestra en dólares (USD), redondeados a cifras
// fáciles a partir de los importes anteriores: la persona los cambia en Precios antes de mandar nada.
// Funciones puras: se prueban sin navegador.

export interface ConceptoTrabajo {
  nombre: string;
  precio: number;
}

export interface TipoTrabajo {
  id: string;
  /** Nombre corto del tipo de trabajo, como lo elige la persona. */
  nombre: string;
  conceptos: ConceptoTrabajo[];
}

const TIPOS_POR_OFICIO: Record<string, TipoTrabajo[]> = {
  Electricista: [
    {
      id: 'instalacion',
      nombre: 'Instalación',
      conceptos: [
        { nombre: 'Instalación de tomacorriente', precio: 12 },
        { nombre: 'Instalación de breaker', precio: 20 },
        { nombre: 'Mano de obra', precio: 30 },
      ],
    },
    {
      id: 'reparacion',
      nombre: 'Reparación',
      conceptos: [
        { nombre: 'Revisión de falla', precio: 15 },
        { nombre: 'Cambio de tomacorriente', precio: 8 },
        { nombre: 'Mano de obra', precio: 20 },
      ],
    },
    {
      id: 'tablero',
      nombre: 'Cambio de tablero',
      conceptos: [
        { nombre: 'Tablero 8 circuitos', precio: 60 },
        { nombre: 'Disyuntor doble', precio: 25 },
        { nombre: 'Mano de obra', precio: 40 },
      ],
    },
  ],
  Plomero: [
    {
      id: 'destape',
      nombre: 'Destape',
      conceptos: [
        { nombre: 'Destape de tubería', precio: 15 },
        { nombre: 'Visita y diagnóstico', precio: 10 },
        { nombre: 'Mano de obra', precio: 15 },
      ],
    },
    {
      id: 'grifo',
      nombre: 'Llaves y grifería',
      conceptos: [
        { nombre: 'Cambio de llave', precio: 12 },
        { nombre: 'Sellante y accesorios', precio: 5 },
        { nombre: 'Mano de obra', precio: 15 },
      ],
    },
    {
      id: 'sanitario',
      nombre: 'Sanitario',
      conceptos: [
        { nombre: 'Sanitario', precio: 50 },
        { nombre: 'Accesorios de instalación', precio: 15 },
        { nombre: 'Mano de obra', precio: 25 },
      ],
    },
  ],
  Pintor: [
    {
      id: 'habitacion',
      nombre: 'Habitación',
      conceptos: [
        { nombre: 'Preparación y resanes', precio: 40 },
        { nombre: 'Pintura de habitación', precio: 110 },
        { nombre: 'Mano de obra', precio: 65 },
      ],
    },
    {
      id: 'fachada',
      nombre: 'Fachada',
      conceptos: [
        { nombre: 'Preparación de fachada', precio: 80 },
        { nombre: 'Pintura de fachada', precio: 190 },
        { nombre: 'Mano de obra', precio: 95 },
      ],
    },
    {
      id: 'retoques',
      nombre: 'Retoques',
      conceptos: [
        { nombre: 'Retoques y resanes', precio: 25 },
        { nombre: 'Mano de obra', precio: 30 },
      ],
    },
  ],
};

/** Oficio escrito a mano o no listado: tipos genéricos de cualquier técnico. */
const TIPOS_GENERICOS: TipoTrabajo[] = [
  {
    id: 'visita',
    nombre: 'Visita y diagnóstico',
    conceptos: [
      { nombre: 'Visita y diagnóstico', precio: 10 },
      { nombre: 'Mano de obra', precio: 20 },
    ],
  },
  {
    id: 'basico',
    nombre: 'Trabajo básico',
    conceptos: [
      { nombre: 'Trabajo básico', precio: 15 },
      { nombre: 'Mano de obra', precio: 20 },
    ],
  },
  {
    id: 'a-medida',
    nombre: 'Trabajo a medida',
    conceptos: [
      { nombre: 'Materiales', precio: 40 },
      { nombre: 'Mano de obra', precio: 50 },
    ],
  },
];

/** Oficios que se eligen con botón en el onboarding (los demás se escriben a mano). */
export const OFICIOS_ONBOARDING = ['Electricista', 'Plomero', 'Pintor'] as const;

/** Tipos de trabajo del oficio; si no hay catálogo propio, los genéricos. */
export function tiposDeOficio(oficio: string | null | undefined): TipoTrabajo[] {
  return (oficio && TIPOS_POR_OFICIO[oficio]) || TIPOS_GENERICOS;
}

/** El tipo con ese id dentro del oficio; si no existe, el primero. */
export function tipoDeTrabajo(oficio: string | null | undefined, id: string | null | undefined): TipoTrabajo {
  const tipos = tiposDeOficio(oficio);
  return tipos.find((t) => t.id === id) ?? tipos[0];
}

/** Lista de precios inicial del oficio: todos sus conceptos, sin repetir nombres (sin importar mayúsculas). */
export function preciosDelOficio(oficio: string | null | undefined): ConceptoTrabajo[] {
  const vistos = new Set<string>();
  const lista: ConceptoTrabajo[] = [];
  for (const tipo of tiposDeOficio(oficio)) {
    for (const concepto of tipo.conceptos) {
      const clave = concepto.nombre.toLowerCase();
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      lista.push(concepto);
    }
  }
  return lista;
}
