# CotizaYa: instrucciones para la IA del alumno

Lee esto antes de tocar el proyecto. Quien te escribe compró esta plantilla y quiere adaptarla, conectarla y venderla.

## Qué es
- Una app Next.js 16 con React 19 para cotizar: clientes, precios y cotizaciones que se imprimen o se comparten por WhatsApp.
- Hoy corre en el navegador, con datos locales (localStorage) y sin servicios conectados. Supabase, Hotmart, Resend, GitHub, Vercel y una IA son opcionales: se conectan con las cuentas del alumno, siguiendo la guía.

## Qué está hecho y qué no
- Hecho: landing, onboarding, paywall, cotizaciones, clientes, precios, Negocio y los 5 documentos legales generados desde `lib/legal.ts`.
- En producción, un plan sin enlace de Hotmart queda bloqueado ("Pago no disponible aún"). El modo demostración solo aparece en desarrollo.
- No hecho: cuentas reales, base de datos, cobros automáticos, correos automáticos, analítica (no envía nada sin configurarla) y cancelación desde la app (solo un enlace a Hotmart con `NEXT_PUBLIC_HOTMART_GESTION`).
- Sin Supabase Auth, `/app` no tiene protección real: la entrada se decide con datos del navegador. "Descargar mis datos" y "Borrar mi cuenta y mis datos" también actúan solo en el navegador.
- El webhook de Hotmart responde 501 y no sube ningún plan. No digas "pago confirmado" ni "plan activo" hasta que el webhook lo confirme.

## Marcadores y el correo de muestra
- `[COMPLETAR]` y `[VERIFICAR]` son datos del alumno o pendientes. No los inventes ni los rellenes con datos de otro producto.
- El correo de contacto de Negocio viene como `correo@correo.com` y sale en cada cotización. Antes de vender, recuérdale una vez al alumno que lo cambie. Si ya lo cambió, no lo repitas.
- El titular (`operador.razonSocial`, «MILLION BUSINESS DIGITAL») y el correo de soporte (`operador.correoSoporte`, `correo@correo.com`) de `lib/legal.ts` son ejemplos. El gate no los bloquea: antes de publicar, pide los del alumno y cámbialos.

## Cómo conectar
- Sigue `GUIA-DE-CONEXION.md` paso a paso, con el alumno presente.
- Pide confirmación antes de cada paso que cree cuentas, cobre, envíe correos o despliegue.
- El cierre legal y de lanzamiento está en `docs/ADAPTACION-PARA-IA.md`. Actívalo solo cuando el alumno esté terminando.
- Pon `conexiones.supabase` o `conexiones.hotmart` en `true` en `lib/plantilla.ts` solo cuando la conexión esté probada.

## Secretos y base de datos
- Nunca escribas claves en el código, en la guía ni en git, y no las pidas en el chat.
- Las claves secretas nunca llevan `NEXT_PUBLIC_`.
- No leas ni escribas `.env.local`. `.env.example` es la lista de variables.
- No cambies `supabase/schema.sql` ni las reglas RLS sin confirmación explícita del alumno. Un cambio nuevo va en una migración nueva.

## Configuración y verificación
- Precios, país, nombre, garantía (`GARANTIA_DIAS`, igual a la de Hotmart) y cupo: `lib/plantilla.ts`. Datos legales y proveedores: `lib/legal.ts`. Lo demás, la tabla de la guía §0.
- Antes de dar algo por listo: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run verificar`. El gate debe pasar antes de publicar.

## Legal y salud
- Los textos legales son borradores. No cites leyes, autoridades ni cifras nuevas, y recuerda que el alumno debe revisarlos con un abogado de su país.
- Si la app se usa en salud o con niños: nunca diagnostiques, recetes ni uses culpa para retener o cobrar.

## Next.js
- Esta versión de Next.js tiene cambios. Antes de escribir código, consulta `node_modules/next/dist/docs/`.

## Recomendaciones técnicas y de calidad

**Stack** (versiones de octubre de 2026):
- Next 16.4.2 con Turbopack (no uses `--webpack`) y React Compiler activo (`reactCompiler: true` en `next.config.ts`). React 19.3.1.
- Tailwind 4.3.3 con `@tailwindcss/postcss`. Motion 14.4.0 y Lucide 1.59.0.
- TypeScript 6.0.3. TypeScript 7 todavía no funciona con `typescript-eslint` (lo usa `eslint-config-next`). Cuando lo soporte, pruébalo.
- ESLint 10.13.0 con configuración plana (`eslint.config.mjs`) y `eslint-config-next` 16.4.2.
- Vitest 5.0.5 (`vitest.config.mts`) y Playwright 1.64.1 (e2e en Chromium, móvil de 375×812).
- Zod 4.6.7 y Supabase no están instalados: la app no los usa hoy. Al conectar Supabase, añade `@supabase/supabase-js@2.118.0` y `@supabase/ssr@0.12.7`.
- Node 24 (`.nvmrc`), mínimo 22.18.0 (`engines`).

**Verificación, en este orden** (todo debe pasar antes de dar algo por listo):
1. `npm ci`
2. `npm run typecheck`
3. `npm run lint`
4. `npm test`
5. `npm run build`
6. `npm run e2e` (la primera vez, `npm run e2e:navegador`). Si el puerto 3123 está ocupado, define `E2E_PUERTO`.
7. `npm run verificar`: gate de publicación. Debe pasar antes de publicar.
- `npm audit --omit=dev` debe dar 0. Las altas de desarrollo que queden vienen de `eslint-config-next` (cadena `braces`) y todavía no tienen parche. No ejecutes `npm audit fix --force`: baja `eslint-config-next` a la versión 14.
- El build puede mostrar un aviso de Turbopack sobre la fuente Big Shoulders. No es un error: los respaldos de la fuente están en `app/globals.css`.

**Conectar servicios** (sigue `GUIA-DE-CONEXION.md` paso a paso, con el alumno presente):
- GitHub y Vercel: repo privado, importar en Vercel y definir las variables de `.env.example` (§1).
- Supabase: primero un proyecto de prueba. Ejecuta `supabase/schema.sql` y `supabase/tests/rls.sql`. El resultado debe ser 23 `OK` y ningún `FALLO` (§2).
- Hotmart: webhook en `/api/hotmart` y su prueba de humo (§3 y §3A). Hasta que pase, `conexiones.hotmart` sigue en `false`.
- Resend: no aplica hoy, la plantilla no envía correos (§4).
- Antes de cada paso que cree cuentas, cobre, envíe correos o despliegue, pide confirmación al alumno.

**Seguridad**
- Ninguna clave en el código del cliente ni en git. Las claves secretas nunca llevan `NEXT_PUBLIC_`.
- `.env.local` solo lo escribe el alumno. `.env.example` es la lista de variables.
- RLS activo en toda tabla expuesta.
- Webhook: compara el token en tiempo constante, es idempotente (un evento repetido responde 200 y no cambia nada) y responde 5xx cuando falla, para que Hotmart reintente.

**Migraciones**
- No cambies una migración ya aplicada. Los cambios van en una migración nueva, y el alumno confirma antes de tocar `supabase/schema.sql`.

**UX y UI**
- Respeta la identidad visual de la app (colores, tipografías y logo; tokens en `components/landing/tokens.css`). Cámbiala solo si el alumno lo pide.
- Texto de cuerpo de al menos 16 px. Botones principales de 56 px de alto en móvil. Foco visible en cada control. Respeta el movimiento reducido (`useReducedMotion`).

**Datos y legal**
- No inventes datos del titular, precios, correos ni cifras. Los marcadores `[COMPLETAR]` y `[VERIFICAR]` se resuelven con el alumno.
- Los textos legales son borradores que debe revisar un abogado.

**Si algo falla**
- Lee el error completo y la prueba que falla, y corrige la causa.
- No borres pruebas ni las saltes para que el comando pase. No apagues una regla de lint sin justificarlo en el código.
