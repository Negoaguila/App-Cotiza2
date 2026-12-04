'use client';

import { useEffect } from 'react';
import { reportarError } from '@/lib/analitica';
import { Ilustracion } from '@/components/app/Ilustraciones';
// Red de seguridad general: cualquier fallo inesperado fuera de la app interna (que ya tiene la suya).

export default function ErrorGeneral({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => reportarError(error), [error]);
  return (
    <main className="plano flex min-h-dvh flex-col items-center justify-center bg-[var(--bg)] px-5 text-center text-[var(--text-primary)] [font-family:var(--font-body)]">
      <Ilustracion tipo="desconectado" className="w-[200px]" />
      <h1 className="mt-2 text-[28px] font-bold uppercase [font-family:var(--font-display)]">Algo no salió bien</h1>
      <p className="mt-2 max-w-[34ch] text-[16px] text-[var(--text-secondary)]">No pudimos mostrar esta página. Puedes intentarlo de nuevo o volver al inicio.</p>
      <div className="mt-8 flex w-full max-w-[320px] flex-col gap-3">
        <button type="button" onClick={reset} className="flex h-14 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)]">
          Intentar de nuevo
        </button>
        <a href="/" className="flex h-12 items-center justify-center text-[16px] font-semibold text-[var(--accent-text)]">Volver al inicio</a>
      </div>
    </main>
  );
}
