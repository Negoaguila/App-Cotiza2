import type { Metadata } from 'next';
import { B, Correo, Lista, Nota, P, PaginaLegal, Seccion, Tabla } from '@/components/legal/Legal';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: `Política de Privacidad y Tratamiento de Datos — ${LEGAL.producto}`,
  description: 'Qué datos tratamos, para qué los usamos y cómo ejercer tus derechos al usar CotizaYa.',
};

const S = [
  { id: 'responsable', titulo: 'Quién es el responsable' },
  { id: 'roles', titulo: 'Tus datos y los de tus clientes' },
  { id: 'datos', titulo: 'Qué datos tratamos' },
  { id: 'finalidades', titulo: 'Para qué los usamos' },
  { id: 'autorizacion', titulo: 'Tu autorización' },
  { id: 'terceros', titulo: 'Con quién los compartimos' },
  { id: 'derechos', titulo: 'Tus derechos' },
  { id: 'ejercer', titulo: 'Cómo ejercer tus derechos' },
  { id: 'clientes', titulo: 'Si guardas datos de tus clientes' },
  { id: 'seguridad', titulo: 'Seguridad y conservación' },
  { id: 'menores', titulo: 'Menores de edad' },
  { id: 'cambios', titulo: 'Cambios a esta política' },
  { id: 'autoridad', titulo: 'Autoridad de control' },
];

export default function Privacidad() {
  const o = LEGAL.operador;
  const encargados = LEGAL.encargados.filter((e) => e.activo);
  return (
    <PaginaLegal
      actual="/privacidad"
      titulo="Política de Privacidad y Tratamiento de Datos Personales"
      resumen={`Guardamos solo lo necesario para que armes y compartas tus cotizaciones. No vendemos tus datos ni los de tus clientes. Puedes verlos, corregirlos, descargarlos o borrarlos cuando quieras, y esta política te explica cómo.`}
      secciones={S}
    >
      <Seccion id="responsable" n={1} titulo="Quién es el responsable">
        <P>
          El responsable del tratamiento de los datos de tu cuenta es <B>{o.razonSocial}</B>{o.tipo === 'persona-natural' ? ', persona natural,' : ''} identificado(a) con {o.documento}, con domicilio y dirección de notificaciones en {o.domicilio}, teléfono {o.telefono}, en adelante «{LEGAL.producto}», «nosotros» o «el operador». Esta política se expide en cumplimiento de la Ley 1581 de 2012, el Decreto 1074 de 2015 (que compila el Decreto 1377 de 2013) y demás normas colombianas sobre protección de datos personales.
        </P>
        <P>
          Canal para consultas, reclamos y ejercicio de derechos: <Correo valor={o.correoPrivacidad} />. Sitio: {o.sitio}.
        </P>
      </Seccion>

      <Seccion id="roles" n={2} titulo="Tus datos y los de tus clientes">
        <P>Hay dos clases de datos, con papeles distintos:</P>
        <Lista
          items={[
            <>
              <B>Datos de tu cuenta y de tu negocio</B> (tu correo, el nombre del negocio, etc.): somos <B>Responsables</B> del tratamiento.
            </>,
            <>
              <B>Datos de tus clientes</B> que tú escribes en la app (nombre, teléfono) y el contenido de tus cotizaciones: tú eres el <B>Responsable</B> y nosotros actuamos como <B>Encargados</B>: los tratamos únicamente para prestarte el servicio y siguiendo tus instrucciones. Más abajo explicamos qué te corresponde hacer.
            </>,
          ]}
        />
      </Seccion>

      <Seccion id="datos" n={3} titulo="Qué datos tratamos">
        <Tabla
          cabeza={['Categoría', 'Datos', 'Origen']}
          filas={[
            ['Cuenta', 'Correo electrónico, plan contratado, fecha de registro y de aceptación de estos documentos', 'Tú'],
            ['Negocio', 'Nombre, oficio, teléfono, logo, color, país, moneda, impuesto, vigencia y términos de tus cotizaciones', 'Tú'],
            ['Tus clientes', 'Nombre y teléfono (opcional) de las personas a quienes cotizas', 'Tú'],
            ['Cotizaciones y precios', 'Ítems, cantidades, precios, notas, estados, fechas y registros de seguimiento', 'Tú'],
            ['Dictado', 'El texto resultante de tu dictado. No guardamos el audio (ver Aviso de IA y dictado)', 'Tú'],
            ['Técnicos', 'Dirección IP, tipo de dispositivo y navegador, registros de seguridad y de errores', 'Automático'],
            ['Pagos', 'Los gestiona Hotmart: nosotros no vemos ni guardamos tu tarjeta; recibimos la confirmación y el plan', 'Hotmart'],
            ['Soporte', 'Los mensajes que nos envías y su contenido', 'Tú'],
          ]}
        />
        <P>
          <B>No solicitamos datos sensibles</B> (salud, origen racial, orientación política, biométricos, etc.) <B>ni datos de niños, niñas o adolescentes</B>. Te pedimos no escribirlos en la app.
        </P>
      </Seccion>

      <Seccion id="finalidades" n={4} titulo="Para qué los usamos">
        <Lista
          items={[
            'Crear tu cuenta, autenticarte y mantener tu sesión.',
            'Armar, guardar y compartir tus cotizaciones y documentos con tu marca.',
            'Mostrarte tu panel: lo cotizado, lo que te deben y a quién dar seguimiento.',
            'Gestionar tu plan, cobros, garantías y devoluciones a través de Hotmart.',
            'Enviarte correos de servicio (acceso, avisos de cuenta, cambios en estos documentos).',
            'Atender tus solicitudes de soporte y ejercicio de derechos.',
            'Mantener la seguridad, prevenir fraude y abuso, y cumplir obligaciones legales.',
            'Mejorar el servicio con datos técnicos y agregados, sin identificarte.',
          ]}
        />
        <P>
          No usamos tus datos ni los de tus clientes para publicidad de terceros y <B>no los vendemos</B>.
        </P>
      </Seccion>

      <Seccion id="autorizacion" n={5} titulo="Tu autorización">
        <P>
          Tratamos tus datos con tu autorización previa, expresa e informada, que das al marcar la casilla «Autorizo el tratamiento de mis datos personales» al registrarte. Es una casilla separada de la de Términos y Condiciones (guardamos la fecha y la versión aceptada). Puedes <B>revocarla</B> en cualquier momento escribiendo al canal indicado; si la revocas y no existe un deber legal o contractual de conservar los datos, cerraremos tu cuenta y los suprimiremos.
        </P>
        <P>Las finalidades de la sección 4 son las únicas para las que usamos tus datos; si queremos usarlos para otra, te pediremos una nueva autorización.</P>
      </Seccion>

      <Seccion id="terceros" n={6} titulo="Con quién los compartimos">
        <P>
          Para que el servicio funcione compartimos datos, solo en lo necesario, con proveedores que actúan como encargados (transmisión de datos) bajo contratos y medidas de seguridad. Algunos pueden tratar datos fuera de Colombia, lo que constituye una transmisión o transferencia internacional.
        </P>
        <Tabla
          cabeza={['Proveedor', 'Para qué', 'Dónde pueden tratarse']}
          filas={encargados.map((e) => [e.nombre, e.finalidad, e.ubicacion])}
        />
        {encargados.length === 0 && (
          <Nota>[COMPLETAR: proveedores que usa tu versión (activa los encargados en lib/legal.ts)]</Nota>
        )}
        <Lista
          items={[
            <>
              <B>Dictado por voz:</B> si usas el dictado, el reconocimiento de voz lo hace el navegador de tu dispositivo; en algunos navegadores el audio se envía a un servicio remoto del propio navegador, bajo su política. Nosotros no recibimos el audio.
            </>,
            <>
              <B>Autoridades:</B> cuando una ley o una orden de autoridad competente lo exija.
            </>,
            <>
              <B>Cambio de control:</B> si el negocio se transfiere, tus datos pasarán al nuevo responsable con las mismas garantías y te avisaremos.
            </>,
          ]}
        />
      </Seccion>

      <Seccion id="derechos" n={7} titulo="Tus derechos">
        <P>Como titular de datos personales tienes derecho a:</P>
        <Lista
          items={[
            'Conocer, actualizar y rectificar tus datos.',
            'Solicitar prueba de la autorización que nos diste.',
            'Ser informado, previa solicitud, del uso que hemos dado a tus datos.',
            'Presentar quejas ante la Superintendencia de Industria y Comercio por infracciones a la ley.',
            'Revocar la autorización y/o solicitar la supresión de tus datos cuando no se respeten los principios, derechos y garantías legales.',
            'Acceder en forma gratuita a tus datos personales.',
          ]}
        />
      </Seccion>

      <Seccion id="ejercer" n={8} titulo="Cómo ejercer tus derechos">
        <P>
          Escribe a <Correo valor={o.correoPrivacidad} /> indicando tu nombre, el correo de tu cuenta, qué quieres (consultar, actualizar, rectificar, suprimir o revocar) y, si es el caso, los documentos que lo respalden. También puedes hacerlo directamente en la app: en <B>Negocio → Mis datos</B> puedes descargar toda tu información y borrarla.
        </P>
        <Lista
          items={[
            <>
              <B>Consultas:</B> las atendemos en un máximo de <B>{LEGAL.plazoConsultaDias} días hábiles</B> desde su recibo; si no podemos, te informamos el motivo y la nueva fecha, que no superará 5 días hábiles adicionales.
            </>,
            <>
              <B>Reclamos</B> (corrección, supresión, revocatoria o presunto incumplimiento): los resolvemos en un máximo de <B>{LEGAL.plazoReclamoDias} días hábiles</B> desde el día siguiente a su recibo completo. Si tu reclamo está incompleto, dentro de los 5 días siguientes a recibirlo te pediremos corregirlo; si pasan dos meses sin que aportes lo solicitado, entenderemos que desististe. Si no logramos resolverlo en el plazo, te informaremos los motivos y la nueva fecha, que no superará 8 días hábiles adicionales.
            </>,
            'La supresión no procede cuando exista un deber legal o contractual de conservar los datos (por ejemplo, registros de facturación del pago).',
          ]}
        />
        <P>El ejercicio de tus derechos es gratuito.</P>
      </Seccion>

      <Seccion id="clientes" n={9} titulo="Si guardas datos de tus clientes">
        <P>
          Cuando registras a un cliente (nombre, teléfono), eres tú quien decide para qué lo haces. Como Responsable de esos datos te corresponde:
        </P>
        <Lista
          items={[
            'Tener su autorización o una base legal para tratar sus datos, e informarle para qué los usas (cotizarle y hacer seguimiento).',
            'Usar esos datos solo para el trabajo cotizado y no compartirlos con terceros sin su permiso.',
            'Atender a tu cliente si pide ver, corregir o borrar sus datos. Nosotros te damos las herramientas (editar y borrar clientes) y te ayudaremos si nos lo pides.',
            'No cargar datos sensibles ni de menores de edad.',
          ]}
        />
        <Nota>Tu seguimiento por WhatsApp lo envías tú desde tu propia cuenta de WhatsApp; {LEGAL.producto} solo prepara el texto y abre el enlace.</Nota>
      </Seccion>

      <Seccion id="seguridad" n={10} titulo="Seguridad y conservación">
        <P>
          Aplicamos medidas técnicas razonables, como conexiones cifradas (HTTPS). Ningún sistema es infalible; si ocurre un incidente que afecte tus datos te lo informaremos y lo reportaremos a la autoridad cuando corresponda.
        </P>
        <P>
          Conservamos tus datos mientras tu cuenta esté activa. Si la cierras, los borramos en un máximo de <B>{LEGAL.borradoTrasCancelacionDias} días</B>, salvo los que debamos guardar por obligación legal (p. ej. soportes de pagos y facturación) y por el tiempo que esa obligación exija.
        </P>
        <P>También usamos almacenamiento local en tu navegador; mira la <a className="underline" href="/cookies">política de cookies y almacenamiento</a>.</P>
      </Seccion>

      <Seccion id="menores" n={11} titulo="Menores de edad">
        <P>
          {LEGAL.producto} está dirigido a personas mayores de {LEGAL.edadMinima} años que ejercen un oficio o negocio. No recopilamos intencionalmente datos de menores; si detectamos una cuenta de un menor, la cerraremos y borraremos sus datos.
        </P>
      </Seccion>

      <Seccion id="cambios" n={12} titulo="Cambios a esta política">
        <P>
          Si cambiamos esta política de forma sustancial te avisaremos por correo o dentro de la app antes de que aplique, y, si cambian las finalidades, pediremos de nuevo tu autorización. La versión vigente y su fecha aparecen al inicio.
        </P>
      </Seccion>

      <Seccion id="autoridad" n={13} titulo="Autoridad de control">
        <P>
          La autoridad de protección de datos en Colombia es la <B>{LEGAL.autoridad.nombre}</B> ({LEGAL.autoridad.sitio}). Puedes acudir a ella si consideras que tus derechos no fueron atendidos, después de haber agotado el trámite con nosotros.
        </P>
      </Seccion>
    </PaginaLegal>
  );
}
