// Plan del negocio, decidido en el servidor. Valida la sesión de Supabase (GET /auth/v1/user) y lee
// `subscriptions` con el token de la PROPIA persona: la RLS deja ver solo su negocio. Nunca usa la clave de servicio.
import { respuestaJson, urlSupabase, valorEnv, type Entorno } from './comun';

export type Plan = 'gratis' | 'mensual' | 'anual';
const PLANES: readonly Plan[] = ['gratis', 'mensual', 'anual'];
const TIEMPO_MAX_MS = 8_000;
const CABECERA_BEARER = /^Bearer\s+([A-Za-z0-9._~+/=-]{10,4096})$/;

/** Token de "Authorization: Bearer <token>", o undefined si la cabecera no es válida. */
export function tokenDeCabecera(cabecera: string | null): string | undefined {
  return cabecera?.match(CABECERA_BEARER)?.[1];
}

/** Plan de la primera fila visible. Sin filas (sin negocio o sin suscripción) o un valor raro: gratis. */
export function planDeFilas(datos: unknown): Plan {
  const fila = Array.isArray(datos) ? datos[0] : undefined;
  const valor = fila !== null && typeof fila === 'object' ? (fila as { plan?: unknown }).plan : undefined;
  return PLANES.find((p) => p === valor) ?? 'gratis';
}

/**
 * Responde { plan, pagado } para la sesión de la cabecera Authorization.
 * 503 sin Supabase conectado o si Supabase no responde; 401 sin sesión válida.
 */
export async function leerPlanDeSesion(cabecera: string | null, env: Entorno, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const url = urlSupabase(env);
  const clave = valorEnv(env, 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  if (!url || !clave) return respuestaJson(503, { error: 'Acceso no disponible: la base de datos no está conectada.' });

  const token = tokenDeCabecera(cabecera);
  if (!token) return respuestaJson(401, { error: 'Falta la sesión.' });

  const cabeceras = { apikey: clave, Authorization: `Bearer ${token}`, Accept: 'application/json' };
  try {
    const usuario = await fetchImpl(`${url}/auth/v1/user`, { headers: cabeceras, signal: AbortSignal.timeout(TIEMPO_MAX_MS) });
    if (usuario.status === 401 || usuario.status === 403) return respuestaJson(401, { error: 'Sesión no válida.' });
    if (!usuario.ok) return respuestaJson(503, { error: 'No se pudo verificar la sesión.' });

    const filas = await fetchImpl(`${url}/rest/v1/subscriptions?select=plan&limit=1`, {
      headers: cabeceras,
      signal: AbortSignal.timeout(TIEMPO_MAX_MS),
    });
    if (filas.status === 401 || filas.status === 403) return respuestaJson(401, { error: 'Sesión no válida.' });
    if (!filas.ok) return respuestaJson(503, { error: 'No se pudo consultar el plan.' });

    const plan = planDeFilas(await filas.json());
    return respuestaJson(200, { plan, pagado: plan !== 'gratis' });
  } catch {
    return respuestaJson(503, { error: 'No se pudo consultar el plan.' });
  }
}
