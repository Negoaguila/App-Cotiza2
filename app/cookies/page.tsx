import type { Metadata } from 'next';
import Link from 'next/link';
import { B, Correo, Lista, Nota, P, PaginaLegal, Seccion, Tabla } from '@/components/legal/Legal';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: `Cookies y almacenamiento local — ${LEGAL.producto}`,
  description: 'Qué almacena CotizaYa en tu navegador y cómo controlarlo.',
};

const S = [
  { id: 'que', titulo: 'Qué son' },
  { id: 'usamos', titulo: 'Qué usamos' },
  { id: 'terceros', titulo: 'Cookies de terceros' },
  { id: 'gestion', titulo: 'Cómo controlarlas' },
  { id: 'cambios', titulo: 'Cambios y contacto' },
];

export default function Cookies() {
  const o = LEGAL.operador;
  return (
    <PaginaLegal
      actual="/cookies"
      titulo="Política de cookies y almacenamiento local"
      resumen={`Solo usamos lo imprescindible para que la app funcione: recordar tu sesión y tus ajustes. ${LEGAL.analiticaActiva ? 'Las cookies de medición solo se activan si las aceptas.' : 'No usamos cookies de publicidad ni de seguimiento.'}`}
      secciones={S}
    >
      <Seccion id="que" n={1} titulo="Qué son">
        <P>
          Las cookies y tecnologías similares (como el almacenamiento local del navegador) son pequeños archivos o datos que un sitio guarda en tu dispositivo para recordar información. Algunas son necesarias para que el servicio funcione; otras sirven para medir el uso o personalizar, y esas requieren tu consentimiento previo.
        </P>
      </Seccion>

      <Seccion id="usamos" n={2} titulo="Qué usamos">
        <Tabla
          cabeza={['Nombre', 'Para qué', 'Tipo', 'Duración']}
          filas={[
            ['cotizaya_demo_session / sesión de acceso', 'Mantener tu sesión, tu plan, tu cupo del mes y que aceptaste estos documentos', 'Necesaria', 'Hasta que cierres sesión'],
            ['Ajustes del negocio', 'Recordar tu país, moneda, impuesto, logo, color y términos', 'Necesaria', 'Hasta que los borres'],
            ['Tus datos de trabajo', 'Precios, clientes y cotizaciones guardados en tu dispositivo (en la versión conectada a servidor, en nuestra base de datos)', 'Necesaria', 'Hasta que los borres'],
            ['Origen de la visita', 'Guardar de qué enlace o campaña llegaste (utm), para atribuir la venta; no contiene datos personales', 'Preferencia', 'Hasta que lo borres'],
            ['Plan visto', 'Recordar el plan que estabas viendo al entrar o registrarte', 'Preferencia', 'Hasta que lo borres'],
            ...(LEGAL.analiticaActiva ? [['Preferencia de cookies', 'Recordar tu elección sobre cookies de medición', 'Necesaria', '12 meses']] : []),
          ]}
        />
        <P>
          Las tipografías se sirven desde nuestro propio dominio (no se descargan de servidores de terceros al abrir la página).
        </P>
        <Nota>
          Las cookies y datos <B>necesarios</B> no requieren tu consentimiento porque sin ellos el servicio que pediste no funciona. {LEGAL.analiticaActiva ? 'Las de medición solo se instalan si las aceptas en el aviso de preferencias.' : 'Hoy no instalamos cookies de medición, publicidad ni seguimiento; si algún día lo hacemos, te pediremos tu consentimiento antes y actualizaremos esta política.'}
        </Nota>
      </Seccion>

      <Seccion id="terceros" n={3} titulo="Cookies de terceros">
        <P>
          Cuando vas al pago, entras a <B>Hotmart</B>, que usa sus propias cookies bajo su política. Si abres un enlace de WhatsApp, esa aplicación aplica la suya. No controlamos esas cookies.
        </P>
      </Seccion>

      <Seccion id="gestion" n={4} titulo="Cómo controlarlas">
        <Lista
          items={[
            <>
              <B>En la app:</B> en Negocio → Mis datos puedes descargar y borrar lo que guardamos en tu dispositivo.
            </>,
            <>
              <B>En tu navegador:</B> puedes bloquear o borrar cookies y datos del sitio desde su configuración. Si bloqueas lo necesario, la app no podrá mantener tu sesión.
            </>,
            ...(LEGAL.analiticaActiva ? [<>
              <B>Preferencias de medición:</B> puedes cambiar tu elección cuando quieras desde el enlace «Preferencias de cookies» al pie de la página.
            </>] : []),
          ]}
        />
      </Seccion>

      <Seccion id="cambios" n={5} titulo="Cambios y contacto">
        <P>
          Si cambiamos las tecnologías que usamos, actualizaremos esta página y su fecha. Más información sobre cómo tratamos tus datos en la <Link className="underline" href="/privacidad">Política de Privacidad</Link>. Dudas: <Correo valor={o.correoPrivacidad} />.
        </P>
      </Seccion>
    </PaginaLegal>
  );
}
