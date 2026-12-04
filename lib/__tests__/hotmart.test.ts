import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { procesarHotmart, planDelEvento, tokenCorrecto, configHotmart } from '../server/hotmart';

// Ningún test toca la red: fetch se simula y se cuenta cada llamada.
const TOKEN = 'token-de-prueba-123';
const CLAVE_SERVICIO = 'clave-servicio-de-prueba';
const ENTORNO = {
  HOTMART_HOTTOK: TOKEN,
  NEXT_PUBLIC_SUPABASE_URL: 'https://proyecto-prueba.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: CLAVE_SERVICIO,
  HOTMART_PRODUCTO_ANUAL: '111111',
  HOTMART_PRODUCTO_MENSUAL: '222222',
};
const URL_RPC = 'https://proyecto-prueba.supabase.co/rest/v1/rpc/aplicar_evento_hotmart';
const CORREO = 'Ana.Prueba@Ejemplo.co';

function evento(sobre: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'evt-0001',
    event: 'PURCHASE_APPROVED',
    data: {
      product: { id: 111111 },
      buyer: { email: CORREO },
      purchase: { transaction: 'HP00000001' },
    },
    ...sobre,
  };
}

function peticion(cuerpo: unknown, token: string | null = TOKEN): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token !== null) headers['x-hotmart-hottok'] = token;
  return new Request('https://app.test/api/hotmart', {
    method: 'POST',
    headers,
    body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
  });
}

/** fetch simulado: responde `cuerpo` con `estado`. */
function fetchSimulado(cuerpo: unknown = 'aplicado', estado = 200) {
  return vi.fn(async (_url: string | URL | Request, _init?: RequestInit) =>
    new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } }),
  );
}

let consola: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  consola = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  consola.mockRestore();
});

describe('sin configuración: 503 y ninguna llamada', () => {
  const casos: Array<[string, Record<string, string>]> = [
    ['sin HOTMART_HOTTOK', { ...ENTORNO, HOTMART_HOTTOK: '' }],
    ['sin NEXT_PUBLIC_SUPABASE_URL', { ...ENTORNO, NEXT_PUBLIC_SUPABASE_URL: '' }],
    ['sin SUPABASE_SERVICE_ROLE_KEY', { ...ENTORNO, SUPABASE_SERVICE_ROLE_KEY: '' }],
    ['sin ningún producto de Hotmart', { ...ENTORNO, HOTMART_PRODUCTO_ANUAL: '', HOTMART_PRODUCTO_MENSUAL: '' }],
    ['con una URL que no es http', { ...ENTORNO, NEXT_PUBLIC_SUPABASE_URL: 'ftp://x.test' }],
    ['sin nada', {}],
  ];
  it.each(casos)('%s responde 503', async (_nombre, env) => {
    const fetchFalso = fetchSimulado();
    const res = await procesarHotmart(peticion(evento()), env, fetchFalso);
    expect(res.status).toBe(503);
    expect(fetchFalso).not.toHaveBeenCalled();
  });
  it('sin configuración no revela qué falta', async () => {
    const res = await procesarHotmart(peticion(evento()), {}, fetchSimulado());
    const texto = await res.text();
    expect(texto).not.toMatch(/SUPABASE|HOTTOK|PRODUCTO/);
  });
});

describe('token: comparación en tiempo constante', () => {
  it('un token distinto responde 401 y no llama a la base', async () => {
    const fetchFalso = fetchSimulado();
    expect((await procesarHotmart(peticion(evento(), 'otro-token-123'), ENTORNO, fetchFalso)).status).toBe(401);
    expect(fetchFalso).not.toHaveBeenCalled();
  });
  it('un token de otra longitud (más corto y más largo) también responde 401', async () => {
    expect((await procesarHotmart(peticion(evento(), 'x'), ENTORNO, fetchSimulado())).status).toBe(401);
    expect((await procesarHotmart(peticion(evento(), TOKEN + TOKEN), ENTORNO, fetchSimulado())).status).toBe(401);
  });
  it('sin cabecera responde 401', async () => {
    expect((await procesarHotmart(peticion(evento(), null), ENTORNO, fetchSimulado())).status).toBe(401);
  });
  it('tokenCorrecto compara SHA-256 con timingSafeEqual', () => {
    expect(tokenCorrecto(TOKEN, TOKEN)).toBe(true);
    expect(tokenCorrecto(TOKEN.toUpperCase(), TOKEN)).toBe(false);
    expect(tokenCorrecto(null, TOKEN)).toBe(false);
    expect(tokenCorrecto('', TOKEN)).toBe(false);
  });
});

describe('cuerpo', () => {
  it('un cuerpo que no es JSON responde 400 (con el token bueno)', async () => {
    expect((await procesarHotmart(peticion('{no json'), ENTORNO, fetchSimulado())).status).toBe(400);
  });
  it('un JSON que no es objeto responde 400', async () => {
    expect((await procesarHotmart(peticion([1, 2]), ENTORNO, fetchSimulado())).status).toBe(400);
  });
});

describe('eventos', () => {
  it('PURCHASE_APPROVED del producto anual llama a la función con plan anual y la clave de servicio', async () => {
    const fetchFalso = fetchSimulado('aplicado');
    const res = await procesarHotmart(peticion(evento()), ENTORNO, fetchFalso);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ estado: 'aplicado' });

    expect(fetchFalso).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(URL_RPC);
    expect(init.method).toBe('POST');
    const cabeceras = init.headers as Record<string, string>;
    expect(cabeceras.apikey).toBe(CLAVE_SERVICIO);
    expect(cabeceras.Authorization).toBe(`Bearer ${CLAVE_SERVICIO}`);
    expect(JSON.parse(init.body as string)).toEqual({
      p_clave: 'evt-0001',
      p_tipo: 'PURCHASE_APPROVED',
      p_plan: 'anual',
      p_correo: 'ana.prueba@ejemplo.co',
      p_transaccion: 'HP00000001',
    });
  });

  it('PURCHASE_APPROVED del producto mensual llama con plan mensual', async () => {
    const fetchFalso = fetchSimulado('aplicado');
    await procesarHotmart(peticion(evento({ data: { product: { id: '222222' }, buyer: { email: CORREO }, purchase: { transaction: 'T2' } } })), ENTORNO, fetchFalso);
    const init = (fetchFalso.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(JSON.parse(init.body as string).p_plan).toBe('mensual');
  });

  it('evento repetido: la base dice repetido, la respuesta lo dice y no hay ninguna otra llamada', async () => {
    const fetchFalso = fetchSimulado('repetido');
    const res = await procesarHotmart(peticion(evento()), ENTORNO, fetchFalso);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ estado: 'repetido' });
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it('correo sin cuenta: la base responde pendiente y el webhook responde 200 pendiente', async () => {
    const res = await procesarHotmart(peticion(evento()), ENTORNO, fetchSimulado('pendiente'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ estado: 'pendiente' });
  });

  it('PURCHASE_REFUNDED del producto manda plan gratis', async () => {
    const fetchFalso = fetchSimulado('aplicado');
    const res = await procesarHotmart(peticion(evento({ event: 'PURCHASE_REFUNDED' })), ENTORNO, fetchFalso);
    expect(res.status).toBe(200);
    expect(JSON.parse((fetchFalso.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).p_plan).toBe('gratis');
  });

  it('SUBSCRIPTION_CANCELLATION del producto manda plan gratis', async () => {
    const fetchFalso = fetchSimulado('aplicado');
    await procesarHotmart(peticion(evento({ event: 'SUBSCRIPTION_CANCELLATION' })), ENTORNO, fetchFalso);
    expect(JSON.parse((fetchFalso.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).p_plan).toBe('gratis');
  });

  it('un evento desconocido responde 200 ignorado sin llamar a la base', async () => {
    const fetchFalso = fetchSimulado();
    const res = await procesarHotmart(peticion(evento({ event: 'PURCHASE_COMPLETE' })), ENTORNO, fetchFalso);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ estado: 'ignorado' });
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('un producto que no es el nuestro responde 200 ignorado (no baja ni sube planes)', async () => {
    const fetchFalso = fetchSimulado();
    const res = await procesarHotmart(peticion(evento({ data: { product: { id: 999 }, buyer: { email: CORREO } } })), ENTORNO, fetchFalso);
    expect(await res.json()).toEqual({ estado: 'ignorado' });
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('un reembolso de otro producto no baja el plan', async () => {
    const fetchFalso = fetchSimulado();
    const res = await procesarHotmart(peticion(evento({ event: 'PURCHASE_REFUNDED', data: { product: { id: 999 }, buyer: { email: CORREO } } })), ENTORNO, fetchFalso);
    expect(await res.json()).toEqual({ estado: 'ignorado' });
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('sin id de evento usa tipo:transacción como clave', async () => {
    const fetchFalso = fetchSimulado('aplicado');
    await procesarHotmart(peticion(evento({ id: undefined })), ENTORNO, fetchFalso);
    expect(JSON.parse((fetchFalso.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).p_clave).toBe('PURCHASE_APPROVED:HP00000001');
  });

  it('sin identificador ni transacción responde 400', async () => {
    const fetchFalso = fetchSimulado();
    const res = await procesarHotmart(peticion(evento({ id: undefined, data: { product: { id: 111111 }, buyer: { email: CORREO } } })), ENTORNO, fetchFalso);
    expect(res.status).toBe(400);
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('sin correo del comprador responde 400', async () => {
    const fetchFalso = fetchSimulado();
    const res = await procesarHotmart(peticion(evento({ data: { product: { id: 111111 }, purchase: { transaction: 'T' } } })), ENTORNO, fetchFalso);
    expect(res.status).toBe(400);
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('toma el correo del suscriptor cuando no hay comprador', async () => {
    const fetchFalso = fetchSimulado('aplicado');
    await procesarHotmart(peticion(evento({ data: { product: { id: 111111 }, subscriber: { email: 'SUB@ejemplo.co' } } })), ENTORNO, fetchFalso);
    expect(JSON.parse((fetchFalso.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).p_correo).toBe('sub@ejemplo.co');
  });
});

describe('error de base: 500 para que Hotmart reintente', () => {
  it('la base responde 500 y el webhook responde 500', async () => {
    const res = await procesarHotmart(peticion(evento()), ENTORNO, fetchSimulado({ message: 'boom' }, 500));
    expect(res.status).toBe(500);
  });
  it('la red falla (fetch lanza) y el webhook responde 500', async () => {
    const fetchFalso = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    const res = await procesarHotmart(peticion(evento()), ENTORNO, fetchFalso as unknown as typeof fetch);
    expect(res.status).toBe(500);
  });
  it('una respuesta que no es un estado conocido cuenta como fallo', async () => {
    const res = await procesarHotmart(peticion(evento()), ENTORNO, fetchSimulado('raro'));
    expect(res.status).toBe(500);
  });
  it('en el error no salen ni el correo, ni la clave, ni el token', async () => {
    const res = await procesarHotmart(peticion(evento()), ENTORNO, fetchSimulado({ message: CORREO }, 500));
    const texto = await res.text();
    expect(texto).not.toContain('ejemplo.co');
    expect(texto).not.toContain(CLAVE_SERVICIO);
    expect(texto).not.toContain(TOKEN);
    const registro = consola.mock.calls.flat().join(' ');
    expect(registro).not.toContain('ejemplo.co');
    expect(registro).not.toContain(CLAVE_SERVICIO);
  });
});

describe('helpers', () => {
  it('planDelEvento: aprobado da el plan del producto; reembolso y cancelación dan gratis', () => {
    const cfg = { productoAnual: '1', productoMensual: '2' };
    expect(planDelEvento('PURCHASE_APPROVED', '1', cfg)).toBe('anual');
    expect(planDelEvento('PURCHASE_APPROVED', '2', cfg)).toBe('mensual');
    expect(planDelEvento('PURCHASE_REFUNDED', '1', cfg)).toBe('gratis');
    expect(planDelEvento('SUBSCRIPTION_CANCELLATION', '2', cfg)).toBe('gratis');
    expect(planDelEvento('PURCHASE_APPROVED', '3', cfg)).toBeNull();
    expect(planDelEvento('PURCHASE_APPROVED', undefined, cfg)).toBeNull();
  });
  it('configHotmart pide un solo producto como mínimo', () => {
    expect(configHotmart({ ...ENTORNO, HOTMART_PRODUCTO_MENSUAL: '' })).not.toBeNull();
    expect(configHotmart({ ...ENTORNO, HOTMART_PRODUCTO_ANUAL: '', HOTMART_PRODUCTO_MENSUAL: '' })).toBeNull();
  });
});
