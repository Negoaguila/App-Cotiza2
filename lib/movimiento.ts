// Movimiento de la app: un solo vocabulario de resortes y tiempos para que todo
// "se sienta" de la misma familia. Cada pantalla importa de aquí; nada de números sueltos.

export const RESORTE = {
  /** Toque: respuesta inmediata, casi sin rebote. */
  toque: { type: 'spring', stiffness: 700, damping: 38 },
  /** Entrada de bloques y filas: suave, con un rebote mínimo. */
  entrada: { type: 'spring', stiffness: 380, damping: 32, mass: 0.9 },
  /** Salida: rápida y sin rebote. */
  salida: { type: 'spring', stiffness: 520, damping: 40 },
  /** Celebración: con cuerpo y rebote visible (sellos, logros). */
  celebracion: { type: 'spring', stiffness: 320, damping: 16, mass: 0.8 },
} as const;

export const EASE_SALIDA = [0.16, 1, 0.3, 1] as const;
