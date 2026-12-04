// Genera la tarjeta 4:5 de una cotización lista. Recibe el nombre, oficio, logo y color del negocio en el
// CUERPO (nunca en la URL) y responde una imagen PNG. Sin datos de clientes ni cifras.

import { imagenTarjetaCotizacion, sanearDatosTarjeta } from '@/lib/tarjetaCotizacion';

export const dynamic = 'force-dynamic';

const MAX_CUERPO = 400_000;

export async function POST(req: Request) {
  const texto = await req.text();
  if (texto.length > MAX_CUERPO) return Response.json({ error: 'Datos demasiado grandes.' }, { status: 413 });
  let cuerpo: unknown = null;
  try {
    cuerpo = JSON.parse(texto);
  } catch {
    cuerpo = null;
  }
  const datos = sanearDatosTarjeta(cuerpo);
  if (!datos) return Response.json({ error: 'Datos no válidos.' }, { status: 400 });
  return imagenTarjetaCotizacion(datos);
}
