// 404 en español, con salida clara hacia la landing o la app.

import type { Metadata } from 'next';
import Link from 'next/link';
import { Entrada } from '@/components/app/Ui';
import { Ilustracion } from '@/components/app/Ilustraciones';

export const metadata: Metadata = {
  title: 'Página no encontrada — CotizaYa',
  description: 'La página que buscas no existe en CotizaYa.',
};

export default function NoEncontrada() {
  return (
    <main className="plano flex min-h-dvh flex-col items-center justify-center bg-[var(--bg)] px-5 text-center text-[var(--text-primary)] [font-family:var(--font-body)]">
      <Entrada className="flex flex-col items-center">
      <Ilustracion tipo="desconectado" className="w-[220px]" />
      <p className="mt-2 text-[48px] font-bold leading-none tabular-nums text-[var(--accent-text)] [font-family:var(--font-display)]">404</p>
      <h1 className="mt-3 text-[28px] font-bold uppercase [font-family:var(--font-display)]">Esta página no existe</h1>
      <p className="mt-2 max-w-[32ch] text-[16px] text-[var(--text-secondary)]">Puede que el enlace esté mal escrito o que ya no esté disponible.</p>
      <div className="mt-8 flex w-full max-w-[320px] flex-col gap-3">
        <Link href="/app" className="flex h-14 items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)]">
          Ir a mi panel
        </Link>
        <Link href="/" className="flex h-12 items-center justify-center text-[16px] font-semibold text-[var(--accent-text)]">
          Volver al inicio
        </Link>
      </div>
      </Entrada>
    </main>
  );
}
