'use client';

// Sensación al tocar: vibración corta en los momentos que importan (confirmar,
// cobrar, error). Es opcional y la persona puede apagarla en Negocio. En iPhone el
// navegador no ofrece vibración: ahí simplemente no ocurre nada (sin error).
// No hay sonido a propósito: la app se usa frente al cliente y en obra.

const CLAVE = 'cotizaya:sensacion';

const PATRONES = {
  toque: 8,
  ok: [10, 40, 14],
  cobrada: [12, 50, 12, 50, 28],
  error: [30, 60, 30],
} as const;

export type Haptico = keyof typeof PATRONES;

export function sensacionActiva(): boolean {
  try {
    return window.localStorage.getItem(CLAVE) !== 'apagada';
  } catch {
    return true;
  }
}

export function fijarSensacion(activa: boolean) {
  try {
    if (activa) window.localStorage.removeItem(CLAVE);
    else window.localStorage.setItem(CLAVE, 'apagada');
  } catch {
    /* sin almacenamiento: se queda como está */
  }
}

export function haptico(tipo: Haptico) {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  if (!sensacionActiva()) return;
  try {
    navigator.vibrate(PATRONES[tipo] as number | number[]);
  } catch {
    /* algunos navegadores lo bloquean fuera de un gesto: se ignora */
  }
}
