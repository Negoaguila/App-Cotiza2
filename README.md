# Cotivak — app de cotizaciones (basada en la plantilla CotizaYa)

Cotivak permite crear, guardar y compartir cotizaciones directamente desde el navegador. Es una demostración local: no requiere cuentas, claves ni servicios externos.

Mercado: **solo Latinoamérica hispanohablante**, 17 países de Argentina a Venezuela (lista e impuestos sugeridos en `PAISES` de `lib/plantilla.ts`).

## Para quién es y cuál es el momento "ajá"

- **Cliente ideal:** electricistas, plomeros y pintores independientes que cotizan a mano o en papel, y pierden trabajos porque tardan en mandar la cotización.
- **Momento "ajá":** crear su primera cotización en pocos minutos. Elige su oficio y el trabajo que más hace, y la ve armada con sus precios, lista para mandar.

El onboarding no pide datos de los clientes: el nombre del cliente se pone al mandar la cotización.

## Qué incluye

- Landing, onboarding de cuatro pantallas (oficio, tipo de trabajo, primera cotización guardada y objeciones) y paywall.
- Páginas de venta por oficio para anuncios: `/electricistas`, `/plomeros` y `/pintores` (textos en `lib/oficiosVenta.ts`). El botón lleva el oficio al registro y la bienvenida lo deja marcado.
- Capturas reales de la app en `public/capturas/`. Para rehacerlas: `npm run build`, `npx next start -p 3703` y `node scripts/capturas-landing.mjs` (no muestran correos ni teléfonos de muestra).
- Hoy: por cobrar, cotizado del mes, aceptadas, "Tu mes en Cotivak" y "Para seguir hoy".
- Dictado con el reconocimiento del navegador (o escribir) y un intérprete local que usa SOLO tu lista de precios; pantalla de revisión antes de crear.
- Cotización con cantidades, impuesto simple, consecutivo COT-0001, vigencia y notas; documento con logo y color propios, en PDF para compartir por WhatsApp, descargar o imprimir.
- Estados enviada/aceptada/cobrada con fecha; seguimiento por WhatsApp en tres tonos (lo envía la persona).
- Clientes con totales, lista de precios editable con búsqueda y deshacer, perfil del negocio con vista previa.
- País, moneda y prefijo de WhatsApp configurables.
- Documentos legales listos (términos, privacidad, reembolsos/retracto, cookies, aviso de IA) generados desde `lib/legal.ts`, aceptación al registrarse, y "Descargar/Borrar mis datos" en Negocio.
- Diseño "Papel de obra": modo claro por defecto (legible a pleno sol) y modo oscuro automático según el teléfono; tokens en `components/landing/tokens.css`.

## Cómo abrirla en tu computador

Necesitas Node.js. Dentro de esta carpeta ejecuta:

```bash
npm install
npm run dev
npm test        # pruebas unitarias: intérprete, cálculos, webhook y plan del servidor
npm run e2e     # pruebas de punta a punta del flujo principal (la primera vez: npm run e2e:navegador)
npm run verificar   # gate de publicación: marca lo que falta antes de vender
```

Abre [http://localhost:3000](http://localhost:3000). Solo funciona en el computador donde iniciaste el proyecto.

## Cómo probar el recorrido

1. Crea tu cuenta de demostración con **Crear mi cuenta gratis** (sin tarjeta).
2. Elige tu oficio y el trabajo que más haces.
3. Revisa la cotización armada y guárdala: queda como COT-0001 en tu cuenta.
4. En el plan, **Ahora no** te deja seguir gratis.
5. En **Hoy**, abre la cotización en "Cotizaciones recientes", pon el nombre del cliente y compártela o descárgala.

## Dónde se guardan los datos

Todo se guarda únicamente en el navegador mediante almacenamiento local. No sale de tu computador.

## Cómo reiniciar el demo

Borra los datos del sitio de `localhost:3000` desde la información del sitio del navegador. Al abrir de nuevo tendrás un demo limpio.

## Cobro, garantía y medición

- Cobro y reembolso: todo se cobra y se reembolsa a través de **Hotmart** (suscripción mensual o anual). La garantía es de **7 días** (`GARANTIA_DIAS` en `lib/plantilla.ts`, igual a la de tu producto en Hotmart).
- Precios de la plantilla: **US$7,99 al mes** o **US$79,90 al año** (dos meses gratis), los mismos que muestran la landing y el paywall (`PLANES` en `lib/plantilla.ts`). Prueba gratis de **8 días** en los planes pagos (`PRUEBA_DIAS`), la misma en la landing y el paywall. Precios y prueba sugeridos: confírmalos en Hotmart antes de vender.
- Cada CTA de la landing tiene un `id` estable y `data-evento="inicio-compra"`. La plantilla no carga ningún píxel: cómo conectar Meta (ViewContent e InitiateCheckout) está en `GUIA-DE-CONEXION.md`, apartado 3D.

## Qué no está conectado

No hay inicio de sesión real, pagos, base de datos, IA, seguimiento automático, correos, píxel de medición ni publicación en internet. El dictado usa el reconocimiento del navegador (puede no existir o usar un servicio remoto del propio navegador). “Cobrada” solo registra el avance dentro del demo; no confirma un pago.

## Si quieres conectarla después

Sigue **GUIA-DE-CONEXION.md** (y, si usas un asistente de IA, `docs/ADAPTACION-PARA-IA.md`) (personalización, GitHub, Vercel, Supabase, Hotmart, Resend). Hay un borrador de esquema en `supabase/schema.sql` y las variables esperadas en `.env.example`. No se necesita nada de eso para probar esta entrega local.

## Estructura principal del proyecto

- `app/`: landing, bienvenida y demo.
- `app/app/`: cotizaciones, clientes, precios y negocio.
- `lib/appData.ts`: datos locales.
- `lib/trabajos.ts`: tipos de trabajo y precios iniciales por oficio (onboarding).
- `lib/demoSession.ts`: sesión local del demo.
- `lib/plantilla.ts`: país, moneda, impuesto y pie opcional.
- `lib/parte-de-voz.ts`: intérprete del dictado (con pruebas).
- `components/app/DocumentoCotizacion.tsx`: el documento que recibe el cliente.
