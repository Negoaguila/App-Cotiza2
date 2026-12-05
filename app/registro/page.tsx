'use client';

// Registro — primer paso del modelo onboarding-first REGISTRADO:
// el free tier necesita cuenta desde el inicio para persistir precios/clientes/
// historial. Auth real (magic link/OTP vía Supabase) es
// trabajo de quien conecte esta plantilla — aquí se simula localmente (ver
// lib/demoSession.ts) para que el flujo se pueda ver y probar de punta a punta.
// Por eso NO se muestra un falso "revisa tu correo": no se envía nada todavía.

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { abrirSesionLocal, getCuentaGuardada, mesDe, recordarPlanDeLaUrl, setDemoSession } from '@/lib/demoSession';
import { Logo } from '@/components/app/Marca';
import { LEGAL } from '@/lib/legal';
import { registrarEvento } from '@/lib/analitica';
import { limpiarDatosLocales } from '@/lib/appData';
import { OFICIOS_ONBOARDING } from '@/lib/trabajos';

/** Oficio que trae el enlace de una página por oficio (?oficio=Plomero); solo se aceptan los del onboarding. */
function oficioDeLaUrl(): string {
  const o = new URLSearchParams(window.location.search).get('oficio') ?? '';
  return (OFICIOS_ONBOARDING as readonly string[]).includes(o) ? o : '';
}
import { motion, useReducedMotion } from 'motion/react';

export default function Registro() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [acepto, setAcepto] = useState(false);
  const [autorizo, setAutorizo] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => recordarPlanDeLaUrl(), []);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Escribe un correo válido.');
      return;
    }
    if (!acepto) {
      setError('Para crear tu cuenta, acepta los Términos y Condiciones.');
      return;
    }
    if (!autorizo) {
      setError('Para crear tu cuenta, autoriza el tratamiento de tus datos según la Política de Privacidad.');
      return;
    }
    setError(null);
    setEnviando(true);
    // Guardamos qué versión aceptó, cuándo y cada consentimiento por separado (autorización previa, expresa e informada).
    try {
      const consentimiento = { version: LEGAL.version, fechaISO: new Date().toISOString(), terminos: true, datos: true };
      const guardada = getCuentaGuardada();
      if (guardada && guardada.email.toLowerCase() === email.trim().toLowerCase()) {
        // Misma cuenta de este dispositivo: se reactiva SIN pisar plan, cupo ni datos.
        abrirSesionLocal();
        setDemoSession({ consentimiento });
        router.push(guardada.onboardingCompleto ? '/app' : '/onboarding');
        return;
      }
      // Cuenta nueva: parte limpia (también de datos: no se heredan los clientes de otra persona).
      if (guardada) limpiarDatosLocales();
      setDemoSession({ email, oficio: oficioDeLaUrl(), negocio: '', onboardingCompleto: false, plan: 'gratis', cotizacionesEsteMes: 0, ejemploVisto: false, mesCupo: mesDe(new Date()), consentimiento });
    } catch {
      setEnviando(false);
      setError('No pudimos guardar tu cuenta en este dispositivo (almacenamiento lleno o bloqueado). Libera espacio o permite el almacenamiento del sitio e inténtalo de nuevo.');
      return;
    }
    registrarEvento('registro_creado');
    router.push('/onboarding');
  }

  return (
    <main className="plano relative flex min-h-dvh flex-col bg-[var(--bg)] px-5 py-10 text-[var(--text-primary)] [font-family:var(--font-body)]">
      <div
        aria-hidden="true"
        className="cy-glow pointer-events-none absolute inset-0 -z-10"
        style={{ background: 'radial-gradient(650px 380px at 50% 0%, color-mix(in oklab, var(--accent) 34%, transparent) 0%, transparent 60%), radial-gradient(600px 460px at 100% 100%, color-mix(in oklab, var(--accent) 24%, transparent) 0%, transparent 65%)' }}
      />
      <Link href="/" className="flex min-h-11 items-center gap-2 text-[16px] font-semibold">
        <Logo tamano={22} icono />
      </Link>

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10"
      >
        <h1 className="text-[36px] font-bold leading-[1.05] [font-family:var(--font-display)]">
          Crea tu cuenta <span className="texto-acento">gratis</span>
        </h1>
        <p className="mt-2 text-[16px] leading-snug text-[var(--text-secondary)]">
          Para guardar tu lista de precios, tus clientes y tus cotizaciones — sin tarjeta.
        </p>

        <form onSubmit={onSubmit} className="tarjeta mt-8 flex flex-col gap-3 p-5" style={{ borderLeft: '3px solid var(--accent)', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 20px 100%, 0 calc(100% - 20px))' }} noValidate>
          <label htmlFor="email" className="text-[16px] font-medium text-[var(--text-secondary)]">
            Tu correo
          </label>
          <input
            id="email"
            type="email"
            autoFocus
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            placeholder="tu-correo@gmail.com"
            className="h-14 rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--surface)] px-4 text-[16px] text-[var(--text-primary)] outline-none focus-visible:border-[var(--accent)]"
          />
          <label htmlFor="acepto" className="mt-1 flex min-h-11 items-start gap-3 text-[16px] leading-snug text-[var(--text-secondary)]">
            <input
              id="acepto"
              type="checkbox"
              checked={acepto}
              onChange={(ev) => {
                setAcepto(ev.target.checked);
                if (error) setError(null);
              }}
              className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]"
            />
            <span>
              Acepto los <Link href="/terminos" target="_blank" rel="noopener noreferrer" className="inline-block py-3.5 -my-3.5 font-semibold text-[var(--accent-text)] underline">Términos y Condiciones</Link>.
            </span>
          </label>
          <label htmlFor="autorizo" className="flex min-h-11 items-start gap-3 text-[16px] leading-snug text-[var(--text-secondary)]">
            <input
              id="autorizo"
              type="checkbox"
              checked={autorizo}
              onChange={(ev) => {
                setAutorizo(ev.target.checked);
                if (error) setError(null);
              }}
              className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]"
            />
            <span>
              Autorizo el tratamiento de mis datos personales según la <Link href="/privacidad" target="_blank" rel="noopener noreferrer" className="inline-block py-3.5 -my-3.5 font-semibold text-[var(--accent-text)] underline">Política de Privacidad</Link>.
            </span>
          </label>
          {error && <p role="alert" className="text-[16px] text-[var(--color-error)]">{error}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="mt-2 flex h-14 w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--accent)] active:scale-[0.97] duration-150 text-[18px] font-semibold text-[var(--on-accent)] shadow-[0_8px_30px_color-mix(in_oklab,var(--accent)_25%,transparent)] transition-opacity disabled:opacity-70 [touch-action:manipulation]"
          >
            {enviando ? 'Creando tu cuenta…' : 'Crear mi cuenta gratis'}
          </button>
        </form>

        <p className="mt-6 text-center text-[16px] text-[var(--text-tertiary)]">
          ¿Ya tienes cuenta? <Link href="/entrar" className="inline-flex min-h-11 min-w-11 items-center justify-center font-semibold text-[var(--accent-text)]">Entrar</Link>
        </p>
      </motion.div>
    </main>
  );
}
