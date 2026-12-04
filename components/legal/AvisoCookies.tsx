'use client';

// Aviso de preferencias de cookies NO esenciales. Solo se monta si `LEGAL.analiticaActiva`
// (NEXT_PUBLIC_ANALITICA_ACTIVA=1): la plantilla viene sin analítica y por eso no muestra
// banner (las cookies/almacenamiento necesarios no requieren consentimiento, solo información,
// que está en /cookies). Si instalas analítica, cárgala SOLO cuando `analiticaPermitida()`
// devuelva true: el consentimiento debe ser previo, expreso e informado (Ley 1581, SIC).

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LEGAL } from '@/lib/legal';

const KEY = 'cotizaya_cookies';
type Eleccion = 'aceptadas' | 'rechazadas';

export function analiticaPermitida(): boolean {
  if (typeof window === 'undefined' || !LEGAL.analiticaActiva) return false;
  try {
    return window.localStorage.getItem(KEY) === 'aceptadas';
  } catch {
    return false;
  }
}

export function AvisoCookies() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!LEGAL.analiticaActiva) return;
    const abrir = () => setVisible(true);
    window.addEventListener('cotizaya:cookies', abrir);
    let guardada: string | null = null;
    try {
      guardada = window.localStorage.getItem(KEY);
    } catch {
      /* sin almacenamiento: se pregunta siempre */
    }
    const t = window.setTimeout(() => setVisible(guardada === null), 0);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('cotizaya:cookies', abrir);
    };
  }, []);

  function elegir(e: Eleccion) {
    try {
      window.localStorage.setItem(KEY, e);
    } catch {
      /* se vuelve a preguntar la próxima vez */
    }
    setVisible(false);
  }

  if (!LEGAL.analiticaActiva || !visible) return null;
  return (
    <section
      role="dialog"
      aria-label="Preferencias de cookies"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-[520px] rounded-[var(--radius-card)] border border-[color-mix(in_oklab,var(--text-primary)_20%,transparent)] bg-[var(--surface)] p-4 shadow-[var(--shadow-2)]"
    >
      <p className="text-[16px] leading-snug text-[var(--text-primary)]">
        Usamos cookies necesarias para que {LEGAL.producto} funcione. ¿Nos dejas usar también cookies de medición para mejorar el servicio? Puedes cambiar tu elección cuando quieras.{' '}
        <Link href="/cookies" className="font-semibold text-[var(--accent-text)] underline">Más información</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => elegir('rechazadas')} className="flex h-12 flex-1 items-center justify-center rounded-[var(--radius-button)] border-2 border-[color-mix(in_oklab,var(--text-primary)_35%,transparent)] text-[16px] font-semibold">
          Solo las necesarias
        </button>
        <button type="button" onClick={() => elegir('aceptadas')} className="flex h-12 flex-1 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)]">
          Aceptar todas
        </button>
      </div>
    </section>
  );
}

/** Botón/enlace para reabrir las preferencias (p. ej. en el pie de página). */
export function PreferenciasCookies() {
  if (!LEGAL.analiticaActiva) return null;
  return (
    <>
      {' · '}
      <button type="button" onClick={() => window.dispatchEvent(new Event('cotizaya:cookies'))} className="inline-flex min-h-11 items-center text-[16px] underline underline-offset-4">
        Preferencias de cookies
      </button>
    </>
  );
}
