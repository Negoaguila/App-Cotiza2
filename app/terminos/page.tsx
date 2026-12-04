import type { Metadata } from 'next';
import Link from 'next/link';
import { B, Correo, Lista, Nota, P, PaginaLegal, Seccion } from '@/components/legal/Legal';
import { LEGAL } from '@/lib/legal';
import { CUPO_GRATIS } from '@/lib/plantilla';

export const metadata: Metadata = {
  title: `Términos y Condiciones — ${LEGAL.producto}`,
  description: 'Condiciones de uso de CotizaYa: el servicio, los planes, la garantía y tus responsabilidades.',
};

const S = [
  { id: 'aceptacion', titulo: 'Quiénes somos y aceptación' },
  { id: 'servicio', titulo: 'El servicio y lo que no es' },
  { id: 'cuenta', titulo: 'Tu cuenta' },
  { id: 'planes', titulo: 'Planes, precios y pagos' },
  { id: 'garantia', titulo: 'Garantía, retracto y cancelación' },
  { id: 'uso', titulo: 'Uso aceptable' },
  { id: 'contenido', titulo: 'Tu contenido y tus clientes' },
  { id: 'ia', titulo: 'Dictado e inteligencia artificial' },
  { id: 'propiedad', titulo: 'Propiedad intelectual' },
  { id: 'disponibilidad', titulo: 'Disponibilidad y cambios del servicio' },
  { id: 'responsabilidad', titulo: 'Límites de responsabilidad' },
  { id: 'terminacion', titulo: 'Suspensión y terminación' },
  { id: 'ley', titulo: 'Ley aplicable y conflictos' },
  { id: 'general', titulo: 'Modificaciones y disposiciones generales' },
];

export default function Terminos() {
  const o = LEGAL.operador;
  return (
    <PaginaLegal
      actual="/terminos"
      titulo="Términos y Condiciones de Uso"
      resumen={`${LEGAL.producto} te ayuda a armar y compartir cotizaciones. Estas son las reglas de uso: lo que el servicio hace y no hace, cómo se paga, qué te corresponde a ti y hasta dónde llega nuestra responsabilidad. Léelas antes de crear tu cuenta.`}
      secciones={S}
    >
      <Seccion id="aceptacion" n={1} titulo="Quiénes somos y aceptación">
        <P>
          {LEGAL.producto} es operado por <B>{o.razonSocial}</B>{o.tipo === 'persona-natural' ? ', persona natural,' : ''} ({o.documento}), domicilio en {o.domicilio} («el operador», «nosotros»). Al crear una cuenta o usar el servicio declaras haber leído y aceptas estos Términos, la <Link className="underline" href="/privacidad">Política de Privacidad</Link>, la <Link className="underline" href="/reembolsos">política de garantía y reembolsos</Link>, la <Link className="underline" href="/cookies">política de cookies</Link> y el <Link className="underline" href="/aviso-ia">aviso de IA y dictado</Link>. Si no estás de acuerdo, no uses el servicio.
        </P>
      </Seccion>

      <Seccion id="servicio" n={2} titulo="El servicio y lo que no es">
        <P>{LEGAL.producto} te permite guardar tu lista de precios y clientes, armar cotizaciones (escribiéndolas o dictándolas), compartirlas por WhatsApp o imprimirlas como PDF, y llevar su estado y seguimiento.</P>
        <Nota>
          <B>Importante.</B> {LEGAL.producto} <B>no es</B> un sistema de facturación electrónica ni reemplaza el que exija la autoridad tributaria de tu país; las «cotizaciones» y «cuentas de cobro» que genera <B>no son facturas</B>. Tampoco es asesoría contable, tributaria ni jurídica: el impuesto que configuras es una tasa simple que tú defines y que debes verificar con tu contador. <B>La app no envía, cobra ni notifica nada por su cuenta</B>: tú decides qué compartes y a quién, y tú marcas los estados.
        </Nota>
      </Seccion>

      <Seccion id="cuenta" n={3} titulo="Tu cuenta">
        <Lista
          items={[
            `Debes ser mayor de ${LEGAL.edadMinima} años y tener capacidad legal para contratar, o actuar en nombre de un negocio autorizado.`,
            'Entregas datos verdaderos y los mantienes al día. Una cuenta es personal para tu negocio.',
            'Eres responsable de la actividad en tu cuenta y de cuidar tu acceso. Avísanos de inmediato si sospechas un uso no autorizado.',
          ]}
        />
      </Seccion>

      <Seccion id="planes" n={4} titulo="Planes, precios y pagos">
        <Lista
          items={[
            <>
              <B>Plan gratis:</B> incluye {CUPO_GRATIS} cotizaciones por mes calendario; el cupo se reinicia cada mes y no se acumula.
            </>,
            <>
              <B>Planes de pago</B> (mensual y anual): quitan ese límite y se muestran con su precio en la página de planes antes de pagar. Los precios en dólares, cuando aparecen, son solo de referencia; el cobro se hace en la moneda indicada.
            </>,
            <>
              <B>Cobro:</B> los pagos los procesa Hotmart, que actúa bajo sus propios términos y condiciones. Las suscripciones se renuevan automáticamente al terminar cada periodo hasta que las canceles, y recibirás el comprobante de Hotmart.
            </>,
            'Si cambiamos un precio, te avisaremos con anticipación razonable y aplicará a partir de tu siguiente renovación, para que puedas cancelar antes.',
            'Impuestos: los precios pueden incluir o no los impuestos aplicables según tu país; se indica en el momento del pago.',
          ]}
        />
      </Seccion>

      <Seccion id="garantia" n={5} titulo="Garantía, retracto y cancelación">
        <P>
          Ofrecemos una <B>garantía de devolución de {LEGAL.garantiaDias} días</B> y reconocemos el derecho de retracto cuando la ley lo concede. Las condiciones y el paso a paso están en la <Link className="underline" href="/reembolsos">política de garantía y reembolsos</Link>, que forma parte de estos Términos. {LEGAL.cancelacionConfirmada ? 'Puedes cancelar la renovación de tu suscripción en cualquier momento desde tu compra en Hotmart; conservarás el acceso hasta el final del periodo ya pagado.' : '[COMPLETAR: cómo cancelar la renovación de tu suscripción; confírmalo en Hotmart]'}
        </P>
      </Seccion>

      <Seccion id="uso" n={6} titulo="Uso aceptable">
        <P>Te comprometes a no:</P>
        <Lista
          items={[
            'Usar el servicio para fines ilegales, engañosos o que vulneren derechos de otros (por ejemplo, emitir cotizaciones fraudulentas o suplantar a otro negocio).',
            'Enviar mensajes no solicitados masivos (spam) o acosar a personas con el seguimiento por WhatsApp.',
            'Cargar datos de personas sin tener una base legal para hacerlo, ni datos sensibles o de menores.',
            'Intentar acceder sin autorización a cuentas o sistemas, interferir con el servicio, hacer ingeniería inversa o eludir los límites del plan.',
            'Subir contenido que infrinja derechos de autor, marcas o privacidad de terceros (incluido tu logo).',
          ]}
        />
      </Seccion>

      <Seccion id="contenido" n={7} titulo="Tu contenido y tus clientes">
        <Lista
          items={[
            <>
              <B>Es tuyo.</B> Tus precios, clientes, logo y cotizaciones siguen siendo tuyos. Nos das una licencia limitada, no exclusiva y solo para operar el servicio para ti (guardar, mostrar, generar documentos y hacer copias de seguridad).
            </>,
            <>
              <B>Eres responsable</B> de que los precios, impuestos, condiciones y notas de tus cotizaciones sean correctos y legales, y de cumplir lo que ofrezcas a tus clientes. Revisa siempre cada cotización antes de compartirla.
            </>,
            <>
              <B>Datos de tus clientes:</B> tú eres el responsable de esos datos y nosotros somos tus encargados; consulta la sección 9 de la <Link className="underline" href="/privacidad#clientes">Política de Privacidad</Link>.
            </>,
          ]}
        />
      </Seccion>

      <Seccion id="ia" n={8} titulo="Dictado e inteligencia artificial">
        <P>
          El dictado y la interpretación automática del texto pueden equivocarse. Por eso <B>siempre ves y editas el resultado antes de crear la cotización</B> y nada se crea ni se envía sin tu confirmación. Eres responsable de lo que confirmas. Más detalles en el <Link className="underline" href="/aviso-ia">aviso de IA y dictado</Link>.
        </P>
      </Seccion>

      <Seccion id="propiedad" n={9} titulo="Propiedad intelectual">
        <P>
          El software, el diseño, las marcas, los textos y demás elementos de {LEGAL.producto} son del operador o de sus licenciantes y están protegidos por las leyes de propiedad intelectual. Te damos una licencia personal, limitada, revocable e intransferible para usar el servicio mientras tengas cuenta. No puedes copiar, revender ni crear obras derivadas del servicio. Si nos envías sugerencias, podemos usarlas sin obligación hacia ti.
        </P>
      </Seccion>

      <Seccion id="disponibilidad" n={10} titulo="Disponibilidad y cambios del servicio">
        <P>
          Trabajamos para que el servicio esté disponible, pero no garantizamos que funcione sin interrupciones ni errores: puede haber mantenimientos, fallas de terceros (hosting, correo, pagos, tu navegador o tu conexión) o cambios. Podemos mejorar, modificar o retirar funciones; si un cambio reduce de forma sustancial lo que pagaste, te avisaremos y podrás pedir la devolución proporcional del periodo no usado.
        </P>
      </Seccion>

      <Seccion id="responsabilidad" n={11} titulo="Límites de responsabilidad">
        <P>En la máxima medida permitida por la ley:</P>
        <Lista
          items={[
            'El servicio se presta «tal cual» como herramienta de apoyo; no respondemos por decisiones comerciales, precios o impuestos mal configurados, cotizaciones no aceptadas, clientes perdidos o lucro cesante.',
            'No respondemos por el contenido que tú o tus clientes escriben, ni por el uso que hagas de WhatsApp, del navegador o de servicios de terceros.',
            `Nuestra responsabilidad total frente a ti por cualquier reclamación relacionada con el servicio se limita a lo que hayas pagado en los 12 meses anteriores al hecho.`,
          ]}
        />
        <Nota>
          Nada de lo anterior excluye ni limita responsabilidades que la ley no permite limitar (dolo, culpa grave, daños a la vida o integridad, ni los derechos irrenunciables que tienes como consumidor).
        </Nota>
      </Seccion>

      <Seccion id="terminacion" n={12} titulo="Suspensión y terminación">
        <P>
          Puedes cerrar tu cuenta cuando quieras (y descargar o borrar tus datos desde Negocio → Mis datos). Podemos suspender o cerrar una cuenta que incumpla estos Términos, ponga en riesgo el servicio o la seguridad de otros, o por exigencia legal, avisándote cuando sea posible y dándote la oportunidad de descargar tus datos. Si cerramos tu cuenta sin que hayas incumplido, devolveremos la parte proporcional del periodo pagado y no usado.
        </P>
      </Seccion>

      <Seccion id="ley" n={13} titulo="Ley aplicable y conflictos">
        <P>
          Estos Términos se rigen por las leyes de {LEGAL.pais}. Antes de acudir a un juez, te pedimos escribirnos a <Correo valor={o.correoSoporte} /> para intentar resolver el problema de buena fe. Si no hay acuerdo, los conflictos se resolverán ante los jueces competentes de {LEGAL.ciudadJurisdiccion}, sin perjuicio de que, como consumidor, puedas acudir ante la {LEGAL.autoridad.nombre} y ante el juez de tu domicilio cuando la ley te lo permita.
        </P>
      </Seccion>

      <Seccion id="general" n={14} titulo="Modificaciones y disposiciones generales">
        <Lista
          items={[
            'Podemos actualizar estos Términos. Los cambios sustanciales se avisarán por correo o en la app con anticipación razonable; si sigues usando el servicio después de que apliquen, los aceptas, y si no estás de acuerdo puedes cancelar y pedir la devolución proporcional.',
            'Si una cláusula resulta inválida, las demás siguen vigentes.',
            'Estos Términos y los documentos que enlazan son el acuerdo completo entre tú y el operador sobre el servicio.',
            'No puedes ceder tu cuenta sin nuestro consentimiento; nosotros podemos ceder el servicio a quien lo continúe, con las mismas garantías para ti.',
          ]}
        />
      </Seccion>
    </PaginaLegal>
  );
}
