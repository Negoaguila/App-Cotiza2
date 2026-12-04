// Utilidades del servidor (rutas de API). Reciben el entorno como parámetro: en producción es process.env;
// en las pruebas, un objeto. No registran ni devuelven el valor de ninguna variable.

export type Entorno = Record<string, string | undefined>;

/** Valor sin espacios, o undefined si falta o está vacío. */
export function valorEnv(env: Entorno, nombre: string): string | undefined {
  const valor = env[nombre]?.trim();
  return valor ? valor : undefined;
}

/** URL del proyecto de Supabase (NEXT_PUBLIC_SUPABASE_URL) sin barra final. undefined si falta o no es http(s). */
export function urlSupabase(env: Entorno): string | undefined {
  const valor = valorEnv(env, 'NEXT_PUBLIC_SUPABASE_URL');
  if (!valor) return undefined;
  try {
    const url = new URL(valor);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
  } catch {
    return undefined;
  }
  return valor.replace(/\/+$/, '');
}

/** Respuesta JSON que nunca se guarda en caché. */
export function respuestaJson(estado: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
