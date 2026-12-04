# Guía para la IA que adapta esta plantilla al comprador

> Lee esto si el usuario es quien COMPRÓ la plantilla y te pide adaptarla, conectarla o publicarla. Conectar servicios con SUS cuentas, siguiendo la guía, es justo el trabajo.

## Orden de trabajo (no te saltes ni adelantes pasos)
1. **Personalizar** (nicho, nombre, marca, precios, copy): `GUIA-DE-CONEXION.md` §0. No hables de temas legales todavía. Cuando lleguen a Negocio, recuérdales una vez que el **correo de contacto** viene con `correo@correo.com`, un correo de muestra que sale impreso en cada cotización que reciben sus clientes hasta que lo cambien. Que pongan uno que lean de verdad. Si ya lo cambiaron, no lo repitas.
2. **Conectar** servicios con SUS cuentas: GitHub, Vercel, Supabase, Hotmart, Resend (§1–5 de la guía). Nunca pidas ni escribas claves en el chat ni en archivos versionados: van en `.env.local` y en Vercel.
3. **Cierre antes de publicar** (abajo). Es el único momento para tocar lo legal y de lanzamiento.

## Cuándo activar el cierre (y cuándo NO)
- **Actívalo** cuando el usuario diga que ya casi termina, que quiere publicar/desplegar/lanzar/vender/"poner en producción", cuando ya haya conectado Supabase y Hotmart, o cuando tú vayas a dar la adaptación por terminada.
- **No lo menciones** al inicio ni mientras personaliza o conecta. No insistas ni lo repitas si ya lo cerró; recuérdalo **una sola vez** si ve que va a publicar sin haberlo hecho.
- Pide los datos **una sola vez**, en una sola pregunta, y trabaja con lo que responda. Nunca inventes razón social, cédula, NIT, dirección, teléfono, correos ni dominio.

## Cierre legal (hazlo tú, con los datos que te dé)
1. **`lib/legal.ts`** es la única fuente de los 5 documentos (`/terminos`, `/privacidad`, `/reembolsos`, `/cookies`, `/aviso-ia`). Completa `operador` (tipo, nombre o razón social, documento con prefijo, dirección de notificaciones, teléfono, correos de soporte y privacidad, sitio) y `ciudadJurisdiccion`; pon `configurado: true`. Vienen como EJEMPLO `tipo: 'empresa'`, `razonSocial: 'MILLION BUSINESS DIGITAL'` y `correoSoporte: 'correo@correo.com'`: sustitúyelos por los del alumno. El gate no los bloquea, así que compruébalo tú. Mientras queden datos entre corchetes los documentos muestran un aviso rojo: no publiques con él visible.
2. **Garantía = Hotmart.** Por defecto `GARANTIA_DIAS = 7` en `lib/plantilla.ts` (el plazo habitual y mínimo de Hotmart). Confirma con el usuario qué garantía configuró en su producto de Hotmart y deja el MISMO número: esa constante alimenta la landing, el paywall y los documentos legales. Revisa con `grep -rn "días" app components` que no queden cifras sueltas.
3. **Proveedores reales:** en `encargados` vienen todos apagados (`activo: false`); pon `activo: true` solo en los que de verdad use (Supabase, Vercel, Resend, Hotmart) y en el de IA solo si la integró. Mientras no haya ninguno activo, el aviso de "plantilla sin completar" lo marca como pendiente.
4. **Analítica/cookies:** si instala analítica, `NEXT_PUBLIC_ANALITICA_ACTIVA=1` y cárgala solo si `analiticaPermitida()` es true. Sin analítica, no hace falta banner.
5. **No prometas lo que no esté conectado:** cancelación (configura `NEXT_PUBLIC_HOTMART_GESTION` y pon `cancelacionConfirmada: true` en `lib/legal.ts` solo cuando lo hayas probado en Hotmart), avisos o correos automáticos, cobros. Revisa landing, paywall y documentos contra lo que de verdad hace su versión.
6. **Consentimiento y derechos:** al conectar Supabase, guarda `consentimiento` (versión y fecha) en la tabla de usuarios y haz que "Descargar mis datos" y "Borrar mi cuenta y mis datos" (Negocio) actúen sobre la base de datos, no solo sobre el navegador. Esa es la forma de atender consultas y reclamos de titulares.
7. Verifica: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`; abre las 5 páginas legales sin aviso rojo; enlaces del pie y del registro funcionando. Comprueba que el correo de contacto de Negocio ya no sea `correo@correo.com` (el de muestra, `CORREO_DE_MUESTRA` en `lib/plantilla.ts`) y que sea uno que el usuario lea. Lo mismo para `operador.correoSoporte` y `operador.razonSocial` en `lib/legal.ts`.

## Si el usuario vende como PERSONA NATURAL (lo más probable)
- En `lib/legal.ts` pon `operador.tipo: 'persona-natural'` (hoy viene como `'empresa'`), su nombre completo como en la cédula y `C.C. <número>`. Los documentos ya se redactan en singular ("persona natural").
- **Dirección y teléfono:** la política de datos debe publicar identificación, domicilio/dirección de notificaciones, correo y teléfono del responsable (Decreto 1377 de 2013, art. 13, hoy compilado en el Decreto 1074 de 2015: confírmalo). Si no quiere publicar su casa, que use una dirección de notificaciones alterna (oficina, coworking, apartado). Explícaselo sin dramatizar.
- **Registro Nacional de Bases de Datos (SIC):** la obligación de inscribirse recae en sociedades y entidades sin ánimo de lucro con activos totales superiores a 100.000 UVT (Decreto 090 de 2018); una persona natural normalmente no está obligada, pero **sí debe cumplir todo lo demás de la Ley 1581**: política publicada, autorización previa, atención de consultas (10 días hábiles) y reclamos (15), seguridad y contratos de encargo. Dilo así, sin afirmar que "no tiene que hacer nada".
- **Temas que solo puede resolver con un contador (nómbralos, no los resuelvas tú):** RUT con las actividades y responsabilidades correctas; si su actividad lo vuelve comerciante (matrícula mercantil); IVA, ICA e impuesto de renta sobre lo que cobre; si debe emitir factura y cómo funciona la facturación/retención cuando vende a través de Hotmart (revisa las condiciones de Hotmart para su país); y a nombre de quién queda la cuenta de Hotmart y la de cobro.
- Si más adelante crea una empresa: cambia `tipo` a `'empresa'`, la razón social y el NIT, sube `version` y `vigencia`, y avisa a los usuarios del cambio de responsable.

## Resto de la lista de lanzamiento (cierra con el usuario, sin sermonear)
- Dominio propio, `NEXT_PUBLIC_SITE_URL`, imagen para compartir (OG 1200×630) y correos reales (SPF/DKIM verificados en Resend).
- Supabase: RLS probada con dos usuarios distintos (uno no ve lo del otro), copias de seguridad activas, el cupo gratis contado en servidor.
- Hotmart: producto, ofertas mensual/anual, garantía igual a `GARANTIA_DIAS`, enlaces de checkout en `NEXT_PUBLIC_HOTMART_CHECKOUT_*` (los DOS: si falta uno, ese plan queda bloqueado en producción; hasta entonces el paywall dice "modo demostración" o "pago no disponible"), URL de retorno a `/gracias` (su texto no confirma pagos: cámbialo cuando el webhook funcione), webhook en `app/api/hotmart/route.ts` que sube el plan, y una compra de prueba de punta a punta.
- Cupo y plan en servidor: `CUPO_GRATIS` (lib/plantilla.ts) es el límite en la app y debe ser IGUAL al `3` del trigger `limitar_cupo_gratis` en `supabase/schema.sql`. El borrado de cotizaciones es lógico (`eliminada_at`) para que no sirva para evadir el cupo; filtra `eliminada_at is null` al listar y haz que `eliminarCotizacion` actualice ese campo en vez de borrar.
- Si subes `LEGAL.version`, la app hoy no vuelve a pedir consentimiento: impleméntalo comparando `consentimiento.version` al entrar.
- Marca: revisar que el nombre y el logo no choquen con una marca registrada (consulta de marcas de la SIC) y que las capturas de la landing sean de SU app.
- Prueba en un celular real (dictado, impresión a PDF, uso a pleno sol) y borrar los datos de demostración.

## Qué debes decirle al terminar
Un resumen corto: lo que dejaste cerrado en código, si el **correo de contacto** sigue siendo `correo@correo.com` (recuérdale que lo cambie antes de vender), y, aparte, lo que solo pueden hacer personas (revisión por un abogado de los 5 documentos con sus datos reales, contador para RUT/impuestos/facturación, aceptar los anexos de tratamiento de datos de cada proveedor en sus paneles). Recuérdale que los textos son un punto de partida redactado con la normativa colombiana vigente, que no sustituyen asesoría jurídica y que no pueden garantizar por sí solos la ausencia de reclamaciones.
