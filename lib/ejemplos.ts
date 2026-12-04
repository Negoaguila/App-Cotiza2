// Cotización de EJEMPLO por oficio: la usa el onboarding para enseñar cómo
// queda una cotización y la app la siembra como primer registro. Son datos de
// muestra, no el dictado de la persona: las pantallas lo dicen así.

export interface EjemploCotizacion {
  titulo: string;
  /** Lo que "se oye" mientras el ejemplo se arma. */
  frase: string;
  items: { nombre: string; precio: number; cantidad: number }[];
}

const EJEMPLOS: Record<string, EjemploCotizacion> = {
  Electricista: {
    titulo: 'Cambio de tablero',
    frase: '“Cambio de tablero, un disyuntor doble y mano de obra…”',
    items: [
      { nombre: 'Tablero 8 circuitos', precio: 180000, cantidad: 1 },
      { nombre: 'Disyuntor doble', precio: 70000, cantidad: 1 },
      { nombre: 'Mano de obra', precio: 120000, cantidad: 1 },
    ],
  },
  Plomero: {
    titulo: 'Destape y cambio de llave',
    frase: '“Destape de tubería, cambio de llave y mano de obra…”',
    items: [
      { nombre: 'Destape de tubería', precio: 45000, cantidad: 1 },
      { nombre: 'Cambio de llave', precio: 35000, cantidad: 1 },
      { nombre: 'Mano de obra', precio: 80000, cantidad: 1 },
    ],
  },
};

const EJEMPLO_DEFAULT: EjemploCotizacion = {
  titulo: 'Visita y trabajo básico',
  frase: '“Visita de diagnóstico, trabajo básico y mano de obra…”',
  items: [
    { nombre: 'Visita y diagnóstico', precio: 30000, cantidad: 1 },
    { nombre: 'Trabajo básico', precio: 50000, cantidad: 1 },
    { nombre: 'Mano de obra', precio: 60000, cantidad: 1 },
  ],
};

export function getEjemplo(oficio: string | null | undefined): EjemploCotizacion {
  return (oficio && EJEMPLOS[oficio]) || EJEMPLO_DEFAULT;
}

export function totalEjemplo(e: EjemploCotizacion): number {
  return e.items.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
}
