'use client';

import { useEffect } from 'react';
import { reportarError } from '@/lib/analitica';
// Cualquier fallo inesperado dentro de la app interna cae aquí, con salida clara.

import { MensajeError } from '@/components/app/Ui';

export default function ErrorApp({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => reportarError(error), [error]);
  return (
    <main className="flex min-h-dvh flex-col justify-center bg-[var(--bg)] px-5 text-[var(--text-primary)] [font-family:var(--font-body)]">
      <div className="mx-auto w-full max-w-[400px]">
        <h1 className="text-[22px] font-bold uppercase [font-family:var(--font-display)]">Algo no salió bien</h1>
        <MensajeError texto="No pudimos mostrar esta pantalla. Tus datos guardados en este dispositivo siguen ahí." onReintentar={reset} />
        <a href="/app" className="mt-4 flex h-11 items-center justify-center text-[16px] font-semibold text-[var(--accent-text)]">Volver a Hoy</a>
      </div>
    </main>
  );
}
