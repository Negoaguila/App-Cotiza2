// Plan del negocio que decide el servidor. La sesión va en la cabecera Authorization: Bearer <token>, nunca en la URL.
// Lógica en lib/server/suscripcion.ts (pruebas en lib/__tests__/suscripcion.test.ts).
// Sin Supabase conectado responde 503; sin sesión válida, 401. La app todavía no lo llama: conectarlo es un paso de la guía.
import { leerPlanDeSesion } from '@/lib/server/suscripcion';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return leerPlanDeSesion(req.headers.get('authorization'), process.env);
}
