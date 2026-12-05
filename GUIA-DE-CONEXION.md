# Guía para adaptar y conectar la plantilla

Esta plantilla corre 100 % local (datos en el navegador). Aquí está el orden recomendado para convertirla en TU producto con TUS cuentas. Nada de esto está conectado todavía.

## Bloque `conexiones` y gate de publicación
En `lib/plantilla.ts` hay un bloque `conexiones` con `supabase`, `hotmart` y `resend`, todos en `false` de fábrica. Ponlo en `true` solo cuando hayas conectado el servicio y probado su flujo:
- `supabase: true` cuando `supabase/schema.sql` esté ejecutado en un proyecto de prueba y `supabase/tests/rls.sql` pase sin errores.
- `hotmart: true` cuando los dos enlaces de checkout, `HOTMART_HOTTOK`, los dos `HOTMART_PRODUCTO_*`, Supabase con su clave de servicio estén definidos y la prueba de humo de la sección 3A haya pasado.
- `resend: false`: no aplica. Esta plantilla no envía correos.

Mientras `supabase` o `hotmart` estén en `false`, `npm run verificar` falla y las páginas legales muestran el aviso de plantilla sin completar. El mismo comando también falla si quedan marcadores COMPLETAR o VERIFICAR sin resolver, si los datos legales no están terminados o si el cupo gratis no coincide entre la app y la base. Lee `.env.local` si existe. Pasa cuando todo está listo.

## 0. Antes de conectar: hazla tuya (30–60 min)

| Qué cambiar | Dónde |
|---|---|
| Nombre de la app (metadatos, manifest, marca y textos legales) y del pie "Hecha con…" (actívalo con `activo: true`) | `lib/plantilla.ts` → `NOMBRE_APP`, `PIE_HECHA_CON` |
| País, moneda, impuesto sugerido, prefijo de WhatsApp | `lib/plantilla.ts` → `PAISES`, `DEFAULT_PAIS` |
| Colores y tipografías | `components/landing/tokens.css` y `app/layout.tsx` (la identidad actual está en esos archivos) |
| Profundidad (sombras, labio del botón, textura de papel) y movimiento | Tokens `--elev-*`, `--btn-labio`, `--grano-op` en `tokens.css`; resortes en `lib/movimiento.ts`; vibración en `lib/sensacion.ts`. |
| Logotipo (la «Y» con el rayo), icono y favicon | `components/app/Marca.tsx` (`Logo`, `LetraY`, `Marca`) y `app/icon.svg`. Para usar tu propio logo pasa `logo` a `Hero`/`FooterLegal` o reemplaza esas piezas |
| Ilustraciones por oficio y estados vacíos | `components/app/Ilustraciones.tsx` (SVG con tokens de color; añade un oficio con una función nueva y regístrala en `MAPA`/`tipoDeOficio`) |
| Imagen al compartir el enlace (WhatsApp, redes) | `lib/og.tsx` (usa las fuentes de `app/fonts/`, licencia OFL; si cambias la tipografía cambia también esos archivos) |
| Correo de contacto que sale en cada cotización | Negocio → «Correo de contacto». Viene con `correo@correo.com` de muestra (`lib/plantilla.ts` → `CORREO_DE_MUESTRA`, usado en `ajustesDePais`) y sale en cada cotización hasta que lo cambies. Escribe uno que leas antes de mandar la primera cotización |
| Oficios, tipos de trabajo y precios iniciales del onboarding | `lib/trabajos.ts`, `lib/appData.ts` (`crearPrimeraCotizacion`, `sembrarDatosSiHaceFalta`), `app/onboarding/page.tsx` |
| Vocabulario del dictado (sinónimos, acciones) | `lib/parte-de-voz.ts` (`SINONIMOS`, `ACCIONES`) + pruebas en `lib/__tests__/` |
| Copy de la landing, paywall y precios | `components/landing/PaginaVenta.tsx`, `lib/oficiosVenta.ts` (páginas por oficio), `app/paywall/page.tsx` |
| Capturas de la landing | `public/capturas/` (retómalas con tu marca y tus datos) |
| Páginas legales (privacidad, términos, reembolsos) | `app/privacidad`, `app/terminos`, `app/reembolsos`, `app/aviso-ia` — revísalas con un abogado |

Regla de copy: no prometas en pantalla algo que tu versión no haga (cobros automáticos, avisos, envíos). Hoy el seguimiento solo abre WhatsApp con el mensaje listo.

## 1. GitHub y Vercel
1. Crea tu repositorio y sube el código (`.env.local` nunca se sube).
2. Importa el repositorio en Vercel. Framework: Next.js; sin configuración extra.
3. Define en Vercel las variables de `.env.example` a medida que conectes cada servicio.

## 2. Supabase (base de datos y acceso)
1. Crea un proyecto de PRUEBA (no el de producción). En el SQL Editor, como `postgres`, ejecuta `supabase/schema.sql` y luego `supabase/tests/rls.sql`, todo de una vez. `rls.sql` prueba RLS, consentimiento, cupo, webhook y permisos con dos usuarios, y se deshace sola. Resultado esperado: 23 avisos `OK` y ningún `FALLO`. Si una prueba falla, no publiques. Las pruebas se comprobaron en un Postgres local que imita Supabase; en tu proyecto real, esa primera ejecución es la prueba de verdad. El esquema incluye `pagos_hotmart_eventos` (eventos de Hotmart, sin acceso para la app) y `aplicar_evento_hotmart`, la única función que cambia un plan desde el webhook. El esquema no permite borrar el negocio desde la app (así no se reinicia el cupo); la baja de una cuenta la hará el operador con la clave de servicio, y ese procedimiento todavía no está hecho. Después, en producción, ejecuta solo `schema.sql` (`rls.sql` solo en el proyecto de prueba).
2. Acceso: reemplaza `lib/demoSession.ts` por Supabase Auth (enlace mágico/OTP). Las pantallas usan `getDemoSession`, `setDemoSession`, `getCuentaGuardada`, `cerrarSesionLocal`/`abrirSesionLocal`, `normalizarCupo`, `mesDe` y las funciones del plan visto (`getPlanVisto`, `setPlanVisto`, `esPlanVisto`, `recordarPlanDeLaUrl`). `DemoSession` mezcla datos que en Supabase son tablas distintas: `email`→`auth.users`; `negocio`/`oficio`/`consentimiento`→`businesses`; `plan`→`subscriptions`; `cotizacionesEsteMes` se calcula con `cotizaciones_del_mes()`. **El correo y los datos de clientes viven hoy en claro en `localStorage`: al conectar Supabase deben dejar de guardarse en el navegador.** En el servidor ya existe `GET /api/plan` (`lib/server/suscripcion.ts`): lee el plan con el token de la sesión (cabecera `Authorization: Bearer …`) y con la RLS de la propia persona. La app todavía no lo llama; úsalo para decidir el acceso de pago cuando conectes el inicio de sesión.
3. Datos: reemplaza `lib/appData.ts` manteniendo estos contratos (hoy son síncronos; al volverlos asíncronos ajusta las pantallas que los llaman dentro de `useEffect`):

| Función local | Equivale a |
|---|---|
| `getPrecios / agregarPrecio / actualizarPrecio / eliminarPrecio / restaurarPrecio` | tabla `price_items` |
| `getClientes / getCliente / agregarCliente / actualizarCliente / eliminarCliente / restaurarCliente / getOCrearClientePorNombre` | tabla `clients` |
| `getCotizaciones / getCotizacion / crearCotizacion / actualizarEstadoCotizacion / registrarSeguimiento` | `quotes` + `quote_items` (usa `siguiente_numero_cotizacion` para el consecutivo) |
| `getAjustes / guardarAjustes` | columnas de `businesses` |
| `sembrarDatosSiHaceFalta / cargarPreciosEjemplo / getCotizacionesPorCliente` | datos de arranque y consultas por cliente (en Supabase: un procedimiento de alta y un `select` filtrado) |

4. El cupo gratis (`cotizacionesEsteMes` + `mesCupo` en `demoSession`, se reinicia cada mes) hoy se cuenta en el navegador. El esquema ya lo hace valer en el servidor (`trg_cupo_gratis`, con `cupo_gratis()` igual a `CUPO_GRATIS`): la app debe leer el conteo de `quotes` y no el de `localStorage`, o el cupo sigue siendo evadible desde el navegador.
5. Logo: en lugar de data URL local (`lib/logo.ts`), sube a Supabase Storage y guarda la ruta.

## 3. Hotmart (cobro)
1. Crea tus productos/ofertas (mensual y anual) y pon sus enlaces de checkout en las variables `NEXT_PUBLIC_HOTMART_CHECKOUT_*`. Define LOS DOS: con cada enlace definido, `elegirPlan` (`app/paywall/page.tsx`) redirige al checkout y desaparece el aviso "modo demostración". Si falta uno, ese plan queda bloqueado en producción ("Pago no disponible aún") y nunca se activa sin pago.
2. Precios: edita el objeto `PLANES` de `lib/plantilla.ts` (landing y paywall lo leen) y que coincidan con tus ofertas. Hoy trae US$7,99/mes y US$79,90/año (el anual cobra 10 meses: dos meses gratis). Precios sugeridos: confirma tu oferta en Hotmart antes de vender. Cámbialos aquí y en Hotmart para que coincidan.
3. Webhook: `app/api/hotmart/route.ts` ya está implementado (lógica en `lib/server/hotmart.ts`), pero **inactivo**: sin claves responde 503 y no toca nada. Cómo funciona y qué responde está en el apartado 3A. Mientras no pases su prueba de humo, `conexiones.hotmart` sigue en `false`.
4. Cancelación: define `NEXT_PUBLIC_HOTMART_GESTION` con tu enlace de gestión de compras; Negocio mostrará "Administrar mi plan". Prueba en Hotmart cómo cancela la persona su renovación y, solo entonces, pon `cancelacionConfirmada: true` en `lib/legal.ts`: hasta eso, los documentos muestran un placeholder en lugar de prometer cancelar.
5. Mientras la app no lea el plan del servidor (`GET /api/plan`) y el webhook no esté activo (apartado 3A), no muestres "pago confirmado": la pantalla debe decir la verdad.
6. URL de retorno: en tu producto de Hotmart, apunta el retorno tras el pago a `/gracias`. Esa página dice que el plan todavía no se activa desde ahí; cámbiale el texto cuando el webhook funcione.
7. Prueba gratis: `PRUEBA_DIAS` en `lib/plantilla.ts` está en 8 días, y la app la muestra en la oferta de la landing y en el paywall. Configura la misma prueba en tu oferta de Hotmart antes de vender; si cambias los días, cámbialos aquí también. Si tu oferta no tiene prueba, pon `PRUEBA_DIAS` en 0 y la app deja de mostrarla.

### 3A. Webhook de Hotmart: configurar y probar
**Dirección:** `https://TU-DOMINIO/api/hotmart` (POST). En Hotmart, crea el webhook con esa URL [VERIFICAR: nombre del menú en tu cuenta de Hotmart] y los eventos `PURCHASE_APPROVED`, `PURCHASE_REFUNDED` y `SUBSCRIPTION_CANCELLATION` [VERIFICAR: nombres exactos de los eventos].

**Variables** (en Vercel y en `.env.local`; sin valores en el código):
- `HOTMART_HOTTOK`: el token que configuras en el webhook [VERIFICAR: dónde aparece en Hotmart].
- `HOTMART_PRODUCTO_ANUAL` y `HOTMART_PRODUCTO_MENSUAL`: los IDs numéricos de tus dos productos [VERIFICAR: dónde se ven los IDs en Hotmart]. Define los dos.
- `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (Settings → API del proyecto). La clave de servicio nunca lleva prefijo `NEXT_PUBLIC_`.

**Qué responde:**

| Caso | Respuesta |
|---|---|
| Falta alguna variable de arriba | 503, no procesa nada |
| Cabecera del token ausente o distinta | 401 |
| Cuerpo que no es JSON | 400 |
| `PURCHASE_APPROVED` de tu producto anual o mensual | 200 `aplicado`: el negocio cuyo dueño tiene ese correo pasa a ese plan |
| `PURCHASE_REFUNDED` o `SUBSCRIPTION_CANCELLATION` de tu producto | 200 `aplicado`: vuelve a `gratis` |
| Evento repetido (mismo id) | 200 `repetido`: no cambia nada |
| Otro evento, u otro producto de tu cuenta | 200 `ignorado` |
| Correo sin cuenta en la app | 200 `pendiente`: el evento queda guardado y el plan no cambia |
| Fallo de la base de datos | 500: Hotmart reintenta |

**Decisión pendiente del autor:** quien paga antes de crear su cuenta queda en `pendiente` y su plan no se activa solo; hoy no hay ningún proceso que lo aplique después. Revísalos en la tabla `pagos_hotmart_eventos` (estado `pendiente`, con su correo) y decide cómo activarlos antes de vender. Tampoco se manejan contracargos ni otros eventos [VERIFICAR]: un contracargo no baja el plan solo.

**Prueba de humo (solo en el proyecto de PRUEBA de Supabase y un despliegue de prueba):**
1. Sustituye los marcadores y envía un evento de prueba (o usa el de prueba de Hotmart, si lo tiene [VERIFICAR]). El ID numérico va sin comillas:
   ```bash
   curl -X POST "https://TU-DOMINIO-DE-PRUEBA/api/hotmart" \
     -H "Content-Type: application/json" \
     -H "X-Hotmart-Hottok: TU_HOTTOK" \
     -d '{"id":"prueba-0001","event":"PURCHASE_APPROVED","data":{"product":{"id":TU_ID_ANUAL},"buyer":{"email":"correo-de-una-cuenta-de-prueba"},"purchase":{"transaction":"HP-PRUEBA-0001"}}}'
   ```
2. Respuesta esperada: `{"estado":"aplicado"}`. Repite el mismo comando: `{"estado":"repetido"}`.
3. En el proyecto de prueba, la cuenta de ese correo tiene `subscriptions.plan = 'anual'`.
4. Sin la cabecera del token, o con otro valor, responde 401.
5. `GET /api/plan` con `Authorization: Bearer <token de sesión de Supabase>` responde `{"plan":"anual","pagado":true}`. Como la app todavía no inicia sesión con Supabase, esta prueba la haces con un token que obtengas de Supabase Auth.

**Nombres de Hotmart por confirmar [VERIFICAR]:** cabecera del token (`X-Hotmart-Hottok`), rutas de los campos del evento (`id`, `data.product.id`, `data.purchase.transaction`, `data.buyer.email` o `data.subscriber.email`), nombres de los eventos y dónde se ven el token y los IDs de producto. Están marcados en `lib/server/hotmart.ts`; compruébalos con un evento real del entorno de prueba antes de cambiar nada.

Cuando la prueba pase, pon `supabase: true` y `hotmart: true` en `lib/plantilla.ts` y corre `npm run verificar`. Hasta entonces el gate falla a propósito.

## 3D. Cobro, garantía y píxel de Meta (tráfico de pago)
- **Cobro y reembolso:** todo se cobra y se reembolsa a través de Hotmart; la app no toca el dinero ni pide tu tarjeta. La garantía es de **7 días** (`GARANTIA_DIAS` en `lib/plantilla.ts`, igual a la de tu producto en Hotmart). Cada mención de garantía dice «Garantía de 7 días». La solicitud dentro de esos días se hace desde tu compra en Hotmart; `/reembolsos` lo explica así y no define otro proceso.
- **Frases según el modelo de cobro:** la plantilla vende **suscripción** mensual y anual en Hotmart. No escribas «pago único» ni «cancelas cuando quieras» hasta que lo confirmes: la cancelación se confirma con `cancelacionConfirmada` (apartado 3, punto 4). La prueba de 8 días (`PRUEBA_DIAS`, punto 7) ya aparece en la landing y en el paywall: confírmala en Hotmart antes de vender. Los precios y la prueba de la oferta visible no se marcan como ejemplo.
- **Medición sin scripts de terceros:** la landing no carga ningún script externo. Cada CTA tiene un `id` estable y `data-evento="inicio-compra"`: `cta-hero`, `cta-producto`, `cta-plan-anual`, `cta-plan-mensual`, `cta-final-boton` y `cta-sticky` (`components/landing/PaginaVenta.tsx`, igual en `/` y en `/electricistas`, `/plomeros` y `/pintores`).
- **Conectar el píxel de Meta (cuando lo decidas):** instálalo tú, con tu código de Meta, y dispara dos eventos:
  - `ViewContent` al cargar la portada (`/`) y las páginas por oficio (`/electricistas`, `/plomeros`, `/pintores`).
  - `InitiateCheckout` al hacer clic en un CTA: `document.addEventListener('click', (e) => { if (e.target.closest('[data-evento="inicio-compra"]')) fbq('track', 'InitiateCheckout'); });`
  Antes, pon `NEXT_PUBLIC_ANALITICA_ACTIVA=1` (así aparece el aviso de preferencias de `components/legal/AvisoCookies.tsx`), añade el origen del píxel a la Content-Security-Policy de `next.config.ts` y revisa `/cookies` y `/privacidad`.

## 3B. Medición, SEO y seguridad (ya preparados)
- **Analítica:** `lib/analitica.ts` emite 6 eventos (`registro_creado`, `onboarding_paso` con el nombre de cada pantalla, `onboarding_completado`, `plan_elegido`, `cotizacion_creada`, `seguimiento_abierto`) y no envía nada hasta que actives `NEXT_PUBLIC_ANALITICA_ACTIVA=1`, asignes `proveedor.enviar` y la persona acepte las cookies.
- **SEO:** `app/robots.ts` y `app/sitemap.ts` (usan `NEXT_PUBLIC_SITE_URL`); la app interna, el paywall y el onboarding llevan `noindex`. Agrega una imagen Open Graph 1200×630 en `app/layout.tsx`.
- **Seguridad:** cabeceras básicas en `next.config.ts`. Si añades servicios externos, define una Content-Security-Policy. Webhook de Hotmart: responde 503 hasta que pongas sus claves (apartado 3A).

## 3C. Retención, adquisición y medición (lo que falta para vender de verdad)
- **Retención** (la app local no puede cerrarla sola): (1) correo de seguimiento: con Vercel Cron + Resend, busca `quotes` en estado `enviada` sin `seguimientos` en `SEGUIMIENTO_DIAS` y avisa a la persona (hoy solo se ve en Hoy); (2) resumen semanal por correo (lo cotizado, lo aceptado, lo que debe); (3) para pagos fallidos y renovaciones usa los correos de Hotmart; (4) avisa antes de la renovación anual (pre-aviso del cobro: reduce reembolsos y quejas), ofrece pausa en vez de cancelar y un correo de reactivación a quien canceló (win-back); (5) revisa a quienes dejan de crear cotizaciones y escríbeles. Si los activas, actualiza copy y legales.
- **Adquisición:** agrega la imagen Open Graph (1200×630) en `app/layout.tsx`; la app ya guarda `utm_source/medium/campaign` al entrar (`recordarOrigenDeLaUrl`) y los manda al checkout de Hotmart como `sck`; guárdalos también en `businesses` al registrarse, para atribuir ventas por anuncio; crea páginas por oficio (p. ej. `/electricistas`) clonando la landing con tu copy; programa de afiliados de Hotmart.
- **Medición del embudo:** conecta `proveedor.enviar` de `lib/analitica.ts` y mide: landing → `registro_creado` → `onboarding_completado` → `plan_elegido` → `cotizacion_creada` → `seguimiento_abierto`. Con eso ves dónde se cae la gente.
- **Qué mirar la primera semana:** (a) de cada 100 visitas, cuántas llegan a `registro_creado`; (b) de los registrados, cuántos terminan el onboarding y crean su primera cotización (el "momento ajá"); (c) cuántos usan el cupo gratis completo y ven el paywall; (d) cuántos pagan y de qué `sck`/anuncio vienen; (e) cuántos piden reembolso dentro de la garantía y por qué. Si (b) es bajo, mejora el onboarding; si (c)→(d) es bajo, mira el paywall y la garantía; si (a) es bajo, la landing o el anuncio.

## 4. Resend (correo)
En esta plantilla `conexiones.resend` no aplica: no envía correos. Si lo añades, ponlo en `true` y actualiza el copy de la landing y del paywall.

Casos mínimos: enlace de acceso (lo envía Supabase Auth, configura SMTP con Resend), bienvenida y recordatorios de cotizaciones sin respuesta (hoy NO existen: el seguimiento es manual por WhatsApp). Si los agregas, actualiza el copy de la landing y del paywall.

## 5. Dictado e IA (opcional)
- Dictado: `app/app/dictar/page.tsx` usa el reconocimiento del navegador (en algunos navegadores usa un servicio remoto de ese navegador). Para uno propio, reemplaza `iniciarDictado` por tu servicio de transcripción; la pantalla solo necesita texto.
- Extracción: `interpretarParte(texto, precios)` es local y probada. Puedes sustituirla por una llamada a un modelo de IA que devuelva el mismo `ResultadoParte`; conserva la regla "nunca inventa precios ni ítems" y la pantalla de revisión antes de crear.


## 6. Legal y cierre antes de publicar
Los cinco documentos (`/terminos`, `/privacidad`, `/reembolsos`, `/cookies`, `/aviso-ia`) ya vienen redactados y salen de **un solo archivo: `lib/legal.ts`** (Colombia: Ley 1581 de 2012 y Decreto 1074 de 2015; Ley 1480 de 2011). Los completa tu asistente de IA contigo cuando estés terminando; el detalle paso a paso, para persona natural o empresa, está en **`docs/ADAPTACION-PARA-IA.md`**. En resumen:
- Datos del operador y `configurado: true` en `lib/legal.ts` (hasta entonces los documentos muestran un aviso rojo).
- Titular y correo de soporte vienen como EJEMPLO: `operador.razonSocial` = «MILLION BUSINESS DIGITAL» y `operador.correoSoporte` = `correo@correo.com`. Cambia el titular por tu razón social o tu nombre, y el correo por uno tuyo que vayas a usar con la app: DEBES cambiarlos antes de publicar. El gate no los bloquea; las páginas legales muestran el correo de ejemplo como texto normal, así que cámbialo tú antes de publicar.
- Garantía: `GARANTIA_DIAS` en `lib/plantilla.ts` (7 por defecto) igual a la de tu producto en Hotmart.
- Proveedores activos, analítica solo si la usas, y "Descargar/Borrar mis datos" conectados a tu base de datos.
- Lo que solo hacen personas: abogado (revisión única), contador (RUT, impuestos, facturación) y aceptar los anexos de datos de tus proveedores. Los textos no sustituyen asesoría jurídica.

## 7. Antes de vender (lista corta)
- `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` sin errores.
- `npm run verificar` sin fallos (lee `.env.local`; las variables de Hotmart y Supabase deben estar ahí o en tu sesión).
- `schema.sql` y `rls.sql` con 23 avisos `OK` en tu proyecto de Supabase, y la prueba de humo del apartado 3A hecha en el proyecto de prueba.
- Variables de `.env.example` que vayas a usar, definidas en Vercel: sobre todo `NEXT_PUBLIC_SITE_URL`, los dos `NEXT_PUBLIC_HOTMART_CHECKOUT_*` y `NEXT_PUBLIC_HOTMART_GESTION` (si no la defines, no prometas cancelar en la app).
- Prueba el recorrido completo en un celular real, incluido el dictado y la impresión a PDF.
- `lib/legal.ts` completo (sin aviso rojo en los documentos), dominio y correos reales, y la revisión legal de la sección 6.
- Tus propias capturas, tu propio copy y, cuando tengas clientes, reseñas reales (nunca inventadas).
