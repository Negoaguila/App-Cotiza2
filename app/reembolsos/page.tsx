import type { Metadata } from 'next';
import Link from 'next/link';
import { B, Correo, Lista, Nota, P, PaginaLegal, Seccion, Tabla } from '@/components/legal/Legal';
import { LEGAL } from '@/lib/legal';
import { CUPO_GRATIS } from '@/lib/plantilla';

export const metadata: Metadata = {
  title: `Garantía y reembolsos — ${LEGAL.producto}`,
  description: 'Garantía de devolución, cómo pedirla y cómo cancelar tu suscripción.',
};

const S = [
  { id: 'garantia', titulo: 'Garantía de devolución' },
  { id: 'como', titulo: 'Cómo pedirla' },
  { id: 'retracto', titulo: 'Derecho de retracto' },
  { id: 'cancelar', titulo: 'Cancelar la suscripción' },
  { id: 'plazos', titulo: 'Plazos y medio de devolución' },
  { id: 'otros', titulo: 'Otros casos' },
  { id: 'quejas', titulo: 'Si no estás conforme' },
];

export default function Reembolsos() {
  const o = LEGAL.operador;
  return (
    <PaginaLegal
      actual="/reembolsos"
      titulo="Garantía y política de reembolsos"
      resumen={`Pruébalo sin riesgo: tienes ${LEGAL.garantiaDias} días para pedir la devolución de tu pago si el plan no te sirve. ${LEGAL.cancelacionConfirmada ? 'También puedes cancelar cuando quieras. ' : ''}Aquí explicamos cómo y en qué plazos.`}
      secciones={S}
    >
      <Seccion id="garantia" n={1} titulo="Garantía de devolución">
        <P>
          Si dentro de los primeros <B>{LEGAL.garantiaDias} días</B> corridos desde tu primer pago de un plan, {LEGAL.producto} no te resulta útil, puedes pedir la devolución de lo pagado. No necesitas justificar el motivo. Esta garantía es una <B>ventaja adicional y voluntaria</B> que no limita los derechos que la ley te reconoce como consumidor.
        </P>
        <Tabla
          cabeza={['Situación', 'Qué pasa']}
          filas={[
            ['Primer pago, dentro de ' + LEGAL.garantiaDias + ' días', 'Devolución del 100 % de lo pagado.'],
            LEGAL.garantiaAplicaRenovaciones
              ? ['Renovación mensual o anual automática', 'Si no la esperabas, pídela dentro de los ' + LEGAL.garantiaDias + ' días siguientes al cobro: la devolvemos.']
              : ['Renovación mensual o anual automática', `La garantía cubre el primer pago. ${LEGAL.cancelacionConfirmada ? 'Para no renovar, cancela antes de la fecha de cobro' : '[COMPLETAR: cómo no renovar antes de la fecha de cobro]'}; si se te cobró una renovación que no reconoces, escríbenos y lo revisamos.`],
            ['Después de ' + LEGAL.garantiaDias + ' días', `No hay devolución del periodo en curso${LEGAL.cancelacionConfirmada ? ', pero puedes cancelar la renovación y seguirás con acceso hasta el final del periodo pagado.' : '. [COMPLETAR: cómo cancelar la renovación]'}`],
            ['Plan gratis', 'No tiene costo, así que no hay nada que devolver.'],
          ]}
        />
      </Seccion>

      <Seccion id="como" n={2} titulo="Cómo pedirla">
        <P>
          La solicitud dentro de los {LEGAL.garantiaDias} días la haces tú mismo desde tu compra en <B>Hotmart</B> (en «Mis compras» o con el enlace del correo de confirmación). Hotmart gestiona el reembolso; {LEGAL.producto} no tiene un trámite aparte para esto.
        </P>
        <P>No te pediremos explicaciones ni intentaremos retenerte con presión o culpa.</P>
      </Seccion>

      <Seccion id="retracto" n={3} titulo="Derecho de retracto">
        <P>
          En ventas a distancia (como la contratación por internet), la Ley 1480 de 2011 (Estatuto del Consumidor, artículo 47) reconoce el derecho de retracto: dentro de los <B>{LEGAL.retractoDiasHabiles} días hábiles</B> siguientes a la contratación, cuando el servicio no haya comenzado a ejecutarse en ese plazo, puedes retractarte y se te reintegra el dinero pagado.
        </P>
        <P>
          La garantía de {LEGAL.garantiaDias} días corridos y el retracto de {LEGAL.retractoDiasHabiles} días hábiles cubren, en la práctica, un plazo muy parecido, y <B>siempre respetamos el que resulte más favorable para ti</B>: no tienes que escoger entre uno y otro. Si ejerces cualquiera de los dos, la devolución incluye todo lo pagado y no cobramos penalidad.
        </P>
      </Seccion>

      <Seccion id="cancelar" n={4} titulo="Cancelar la suscripción">
        <Lista
          items={[
            LEGAL.cancelacionConfirmada
              ? 'Cancela desde tu compra en Hotmart (o escribiéndonos) antes de la fecha de renovación para que no se cobre el siguiente periodo.'
              : '[COMPLETAR: paso a paso para cancelar la renovación en Hotmart, confirmado por el operador]',
            LEGAL.cancelacionConfirmada
              ? `Al cancelar conservas el acceso hasta el final del periodo ya pagado, y luego tu cuenta pasa al plan gratis (${CUPO_GRATIS} cotizaciones por mes).`
              : '[COMPLETAR: qué pasa con tu acceso al cancelar]',
            `Tus datos se conservan mientras tu cuenta exista; puedes descargarlos o borrarlos en Negocio → Mis datos.`,
          ]}
        />
      </Seccion>

      <Seccion id="plazos" n={5} titulo="Plazos y medio de devolución">
        <P>
          Hotmart gestiona la devolución por el mismo medio de pago que usaste. El tiempo en que el dinero aparece en tu tarjeta o cuenta depende de Hotmart y de tu entidad financiera (normalmente entre unos días y algunas semanas). Si en ese plazo no lo ves, escríbenos a <Correo valor={o.correoSoporte} /> y te ayudamos a hacerle seguimiento.
        </P>
      </Seccion>

      <Seccion id="otros" n={6} titulo="Otros casos">
        <Lista
          items={[
            <>
              Un cobro que no reconoces o un cobro duplicado: escríbenos a <Correo valor={o.correoSoporte} /> para revisarlo con Hotmart.
            </>,
          ]}
        />
      </Seccion>

      <Seccion id="quejas" n={7} titulo="Si no estás conforme">
        <P>
          Escríbenos primero a <Correo valor={o.correoSoporte} />. Si no llegamos a un acuerdo, puedes presentar tu reclamación ante la <B>{LEGAL.autoridad.nombre}</B> ({LEGAL.autoridad.sitio}). Consulta también los <Link className="underline" href="/terminos">Términos y Condiciones</Link>.
        </P>
        <Nota>Los pagos los procesa Hotmart; sus propias condiciones de pago y reembolso aplican en lo que corresponda a esa plataforma.</Nota>
      </Seccion>
    </PaginaLegal>
  );
}
