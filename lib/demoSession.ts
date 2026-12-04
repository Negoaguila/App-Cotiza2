// Sesión LOCAL simulada (localStorage) para que la plantilla funcione de punta
// a punta sin backend real — CotizaYa se vende como plantilla/código base
// quien la compra conecta su propio
// Supabase Auth (magic link/OTP) y Resend para el correo
// real. Esta capa NUNCA se usa en producción — solo deja el flujo demostrable.

export interface DemoSession {
  email: string;
  oficio: 'Electricista' | 'Plomero' | 'Pintor' | string;
  /** Tipo de trabajo que eligió en el onboarding (id de lib/trabajos.ts). */
  trabajo?: string;
  negocio: string;
  onboardingCompleto: boolean;
  plan: 'gratis' | 'anual' | 'mensual';
  cotizacionesEsteMes: number;
  /** La persona vio el ejemplo del onboarding (no es una cotización suya). */
  ejemploVisto?: boolean;
  /** Mes (YYYY-MM) al que corresponde `cotizacionesEsteMes`; al cambiar de mes el cupo vuelve a 0. */
  mesCupo?: string;
  /** Consentimientos del registro (versión y fecha). `terminos` y `datos` son casillas separadas. */
  consentimiento?: { version: string; fechaISO: string; terminos?: boolean; datos?: boolean };
}

const KEY = 'cotizaya_demo_session';
/** Cerrar sesión NO borra la cuenta: solo la deja "apagada" para poder volver a entrar con el mismo correo. */
const KEY_SESION_OFF = 'cotizaya_sesion_off';

export function mesDe(fecha: Date): string {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
}

/** El cupo gratis es MENSUAL: si la sesión guardada es de otro mes, el contador vuelve a 0.
 * (Sesiones antiguas sin `mesCupo` se toman como del mes actual.) Puro y probado. */
export function normalizarCupo(s: DemoSession, ahora: Date): DemoSession {
  const mes = mesDe(ahora);
  if (!s.mesCupo) return { ...s, mesCupo: mes };
  if (s.mesCupo !== mes) return { ...s, mesCupo: mes, cotizacionesEsteMes: 0 };
  return s;
}

export function getDemoSession(): DemoSession | null {
  if (typeof window === 'undefined') return null;
  try {
    if (window.localStorage.getItem(KEY_SESION_OFF) === '1') return null;
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const guardada = JSON.parse(raw) as DemoSession;
    const s = normalizarCupo(guardada, new Date());
    if (s !== guardada) window.localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  } catch {
    return null;
  }
}

/** La cuenta guardada en este dispositivo (aunque la sesión esté cerrada). */
export function getCuentaGuardada(): DemoSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? normalizarCupo(JSON.parse(raw) as DemoSession, new Date()) : null;
  } catch {
    return null;
  }
}

export function cerrarSesionLocal(): void {
  if (typeof window !== 'undefined') window.localStorage.setItem(KEY_SESION_OFF, '1');
}

export function abrirSesionLocal(): void {
  if (typeof window !== 'undefined') window.localStorage.removeItem(KEY_SESION_OFF);
}

export function setDemoSession(patch: Partial<DemoSession>): DemoSession {
  const actual = getDemoSession() ?? {
    email: '',
    oficio: '',
    negocio: '',
    onboardingCompleto: false,
    plan: 'gratis',
    cotizacionesEsteMes: 0,
    ejemploVisto: false,
    mesCupo: mesDe(new Date()),
  };
  const next: DemoSession = { ...actual, ...patch };
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.localStorage.removeItem(KEY_SESION_OFF);
  }
  return next;
}

export function clearDemoSession(): void {
  if (typeof window !== 'undefined') window.localStorage.removeItem(KEY);
}

// Plan que la persona estaba viendo en la landing: viaja con ella por
// registro/entrar hasta el paywall, para que "Entrar" no le cambie la oferta.
export type PlanVisto = 'anual' | 'mensual';
const KEY_PLAN_VISTO = 'cotizaya_plan_visto';

export function esPlanVisto(valor: string | null | undefined): valor is PlanVisto {
  return valor === 'anual' || valor === 'mensual';
}
export function getPlanVisto(): PlanVisto | null {
  if (typeof window === 'undefined') return null;
  try {
    const v = window.localStorage.getItem(KEY_PLAN_VISTO);
    return esPlanVisto(v) ? v : null;
  } catch {
    return null;
  }
}
export function setPlanVisto(plan: PlanVisto): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(KEY_PLAN_VISTO, plan);
  } catch {
    // Sin almacenamiento: el plan simplemente no se recuerda.
  }
}
/** Guarda el plan que viene en la URL (?plan=) si es válido. */
export function recordarPlanDeLaUrl(): void {
  if (typeof window === 'undefined') return;
  const plan = new URLSearchParams(window.location.search).get('plan');
  if (esPlanVisto(plan)) setPlanVisto(plan);
}

// Origen de la visita (utm_source / utm_medium / utm_campaign): se guarda al entrar y viaja al checkout de
// Hotmart como `sck` para saber de qué anuncio o enlace vino cada venta. No contiene datos personales.
const KEY_ORIGEN = 'cotizaya_origen';

export function recordarOrigenDeLaUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    const q = new URLSearchParams(window.location.search);
    const partes = ['utm_source', 'utm_medium', 'utm_campaign'].map((k) => q.get(k)?.slice(0, 40).replace(/[^\w.-]/g, '')).filter(Boolean);
    if (partes.length && !window.localStorage.getItem(KEY_ORIGEN)) window.localStorage.setItem(KEY_ORIGEN, partes.join('_'));
  } catch {
    /* sin almacenamiento: no se registra el origen */
  }
}

export function getOrigen(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(KEY_ORIGEN);
  } catch {
    return null;
  }
}
