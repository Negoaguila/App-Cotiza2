// Webhook de Hotmart. Toda la lógica está en lib/server/hotmart.ts (probada en lib/__tests__/hotmart.test.ts).
// Sin configuración (HOTMART_HOTTOK, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y un producto) responde 503
// y no hace ninguna llamada. Inactivo hasta que pongas las claves: sin ellas la app sigue en demostración.
import { procesarHotmart } from '@/lib/server/hotmart';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  return procesarHotmart(req, process.env);
}
