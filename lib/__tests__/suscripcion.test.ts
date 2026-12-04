import { describe, expect, it, vi } from 'vitest';
import { leerPlanDeSesion, planDeFilas, tokenDeCabecera } from '../server/suscripcion';

// Ningún test toca la red: fetch se simula. El token de la persona viaja en la cabecera; nunca la clave de servicio.
const PUBLICABLE = 'sb_publishable_prueba_123456';
const CLAVE_SERVICIO = 'clave-servicio-que-no-debe-salir';
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.prueba.firma-de-prueba';
const ENTORNO = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://proyecto-prueba.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: PUBLICABLE,
  SUPABASE_SERVICE_ROLE_KEY: CLAVE_SERVICIO,
};

function respuesta(cuerpo: unknown, estado = 200): Response {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });
}

/** fetch simulado por ruta: /auth/v1/user → usuario; /rest/v1/subscriptions → filas. */
function fetchPorRuta(opciones: { usuario?: Response | Error; filas?: Response | Error }) {
  return vi.fn(async (url: string | URL | Request, _init?: RequestInit) => {
    const ruta = String(url);
    const valor = ruta.includes('/auth/v1/user') ? opciones.usuario ?? respuesta({ id: 'u-1' }) : opciones.filas ?? respuesta([{ plan: 'gratis' }]);
    if (valor instanceof Error) throw valor;
    return valor;
  });
}

const CABECERA = `Bearer ${TOKEN}`;

describe('tokenDeCabecera', () => {
  it('acepta solo "Bearer <token>"', () => {
    expect(tokenDeCabecera(CABECERA)).toBe(TOKEN);
    expect(tokenDeCabecera('Basic abc')).toBeUndefined();
    expect(tokenDeCabecera('Bearer corto')).toBeUndefined();
    expect(tokenDeCabecera('Bearer tiene espacios en medio')).toBeUndefined();
    expect(tokenDeCabecera(null)).toBeUndefined();
  });
});

describe('planDeFilas', () => {
  it('lee el plan de la primera fila', () => {
    expect(planDeFilas([{ plan: 'anual' }])).toBe('anual');
    expect(planDeFilas([{ plan: 'mensual' }])).toBe('mensual');
  });
  it('sin filas o con un valor raro, gratis', () => {
    expect(planDeFilas([])).toBe('gratis');
    expect(planDeFilas([{ plan: 'premium-total' }])).toBe('gratis');
    expect(planDeFilas(null)).toBe('gratis');
    expect(planDeFilas('anual')).toBe('gratis');
  });
});

describe('leerPlanDeSesion', () => {
  it('sin Supabase conectado responde 503 y no llama a la red', async () => {
    const fetchFalso = fetchPorRuta({});
    for (const env of [{}, { ...ENTORNO, NEXT_PUBLIC_SUPABASE_URL: '' }, { ...ENTORNO, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' }]) {
      const res = await leerPlanDeSesion(CABECERA, env, fetchFalso);
      expect(res.status).toBe(503);
    }
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('sin token responde 401 y no llama a la red', async () => {
    const fetchFalso = fetchPorRuta({});
    expect((await leerPlanDeSesion(null, ENTORNO, fetchFalso)).status).toBe(401);
    expect((await leerPlanDeSesion('Bearer x', ENTORNO, fetchFalso)).status).toBe(401);
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('token que Supabase rechaza responde 401 y no pide el plan', async () => {
    const fetchFalso = fetchPorRuta({ usuario: respuesta({ message: 'JWT expired' }, 401) });
    expect((await leerPlanDeSesion(CABECERA, ENTORNO, fetchFalso)).status).toBe(401);
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it('token válido: devuelve el plan leído con el token de la persona', async () => {
    const fetchFalso = fetchPorRuta({ filas: respuesta([{ plan: 'anual' }]) });
    const res = await leerPlanDeSesion(CABECERA, ENTORNO, fetchFalso);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ plan: 'anual', pagado: true });

    const [urlUsuario, initUsuario] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(urlUsuario).toBe('https://proyecto-prueba.supabase.co/auth/v1/user');
    expect((initUsuario.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);

    const [urlPlan, initPlan] = fetchFalso.mock.calls[1] as unknown as [string, RequestInit];
    expect(urlPlan).toBe('https://proyecto-prueba.supabase.co/rest/v1/subscriptions?select=plan&limit=1');
    expect((initPlan.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it('en ninguna llamada aparece la clave de servicio', async () => {
    const fetchFalso = fetchPorRuta({ filas: respuesta([{ plan: 'mensual' }]) });
    await leerPlanDeSesion(CABECERA, ENTORNO, fetchFalso);
    for (const [, init] of fetchFalso.mock.calls as unknown as Array<[string, RequestInit]>) {
      expect(JSON.stringify(init.headers)).not.toContain(CLAVE_SERVICIO);
    }
  });

  it('sin filas visibles (sin negocio o sin suscripción) responde gratis', async () => {
    const res = await leerPlanDeSesion(CABECERA, ENTORNO, fetchPorRuta({ filas: respuesta([]) }));
    expect(await res.json()).toEqual({ plan: 'gratis', pagado: false });
  });

  it('el mensual cuenta como pagado', async () => {
    const res = await leerPlanDeSesion(CABECERA, ENTORNO, fetchPorRuta({ filas: respuesta([{ plan: 'mensual' }]) }));
    expect(await res.json()).toEqual({ plan: 'mensual', pagado: true });
  });

  it('si la consulta del plan devuelve 401 (token caducado), responde 401', async () => {
    const res = await leerPlanDeSesion(CABECERA, ENTORNO, fetchPorRuta({ filas: respuesta({ code: 'PGRST301' }, 401) }));
    expect(res.status).toBe(401);
  });

  it('si Supabase responde 500 o no responde, 503', async () => {
    expect((await leerPlanDeSesion(CABECERA, ENTORNO, fetchPorRuta({ usuario: respuesta({}, 500) }))).status).toBe(503);
    expect((await leerPlanDeSesion(CABECERA, ENTORNO, fetchPorRuta({ filas: respuesta({}, 500) }))).status).toBe(503);
    expect((await leerPlanDeSesion(CABECERA, ENTORNO, fetchPorRuta({ filas: new TypeError('fetch failed') }))).status).toBe(503);
  });

  it('la respuesta nunca es caché', async () => {
    const res = await leerPlanDeSesion(CABECERA, ENTORNO, fetchPorRuta({}));
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });
});
