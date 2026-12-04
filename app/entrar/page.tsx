'use client';

// Entrar — login del modelo REGISTRADO. Auth real (magic link/OTP vía
// Supabase) es trabajo de quien conecte esta plantilla; aquí se simula local
// (lib/demoSession.ts) para que el flujo se pueda probar de punta a punta.

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlContinuar } from '@/components/legal/AlContinuar';
import Link from 'next/link';
import { Logo } from '@/components/app/Marca';
import { abrirSesionLocal, getCuentaGuardada, recordarPlanDeLaUrl } from '@/lib/demoSession';

export default function Entrar() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => recordarPlanDeLaUrl(), []);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Escribe un correo válido.');
      return;
    }
    const existente = getCuentaGuardada();
    if (existente && existente.email.toLowerCase() === email.trim().toLowerCase()) {
      abrirSesionLocal();
      router.push(existente.onboardingCompleto ? '/app' : '/onboarding');
      return;
    }
    // Sin cuenta en este dispositivo: el alta (con aceptación de términos) se hace en /registro.
    setError('No encontramos una cuenta con ese correo en este dispositivo. Crea tu cuenta gratis para continuar.');
  }

  return (
    <main className="plano flex min-h-dvh flex-col bg-[var(--bg)] px-5 py-10 text-[var(--text-primary)] [font-family:var(--font-body)]">
      <Link href="/" className="flex min-h-11 items-center gap-2 text-[16px] font-semibold">
        <Logo tamano={22} icono />
      </Link>

      <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
        <h1 className="text-[28px] font-bold leading-[1.1] [font-family:var(--font-display)]">Entrar a tu cuenta</h1>
        <p className="mt-2 text-[16px] leading-snug text-[var(--text-secondary)]">
          Escribe el correo con el que te registraste.
        </p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3" noValidate>
          <input
            type="email"
            aria-label="Tu correo"
            autoFocus
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            placeholder="tu-correo@gmail.com"
            className="h-14 rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] text-[var(--text-primary)] outline-none focus-visible:border-[var(--accent)]"
          />
          {error && <p className="text-[16px] text-[var(--color-error)]">{error}</p>}
          <button
            type="submit"
            className="mt-2 flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] text-[18px] font-semibold text-[var(--on-accent)] shadow-[0_8px_30px_color-mix(in_oklab,var(--accent)_25%,transparent)] [touch-action:manipulation]"
          >
            Entrar
          </button>
        </form>

        <p className="mt-6 text-center text-[16px] text-[var(--text-tertiary)]">
          ¿No tienes cuenta? <Link href="/registro" className="inline-flex min-h-11 items-center font-semibold text-[var(--accent-text)]">Crear cuenta gratis</Link>
        </p>
        <AlContinuar className="mt-4" />
      </div>
    </main>
  );
}
