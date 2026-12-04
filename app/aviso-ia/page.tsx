import type { Metadata } from 'next';
import Link from 'next/link';
import { B, Correo, Lista, Nota, P, PaginaLegal, Seccion } from '@/components/legal/Legal';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: `Aviso de IA y dictado — ${LEGAL.producto}`,
  description: 'Cómo funciona el dictado y cómo revisas tú cada cotización antes de crearla.',
};

const S = [
  { id: 'dictado', titulo: 'Cómo funciona el dictado' },
  { id: 'interprete', titulo: 'Cómo se arma la cotización' },
  { id: 'revision', titulo: 'Siempre revisas tú' },
  { id: 'datos', titulo: 'Qué pasa con tu voz y tus datos' },
  { id: 'limites', titulo: 'Límites' },
];

export default function AvisoIA() {
  const ia = LEGAL.encargados.find((e) => e.nombre.startsWith('Proveedor de IA'));
  return (
    <PaginaLegal
      actual="/aviso-ia"
      titulo="Aviso sobre el dictado y la inteligencia artificial"
      resumen="Dictar es opcional. La app convierte lo que dices en ítems usando tu lista de precios, nunca inventa precios y nada se crea ni se envía sin que lo revises y confirmes."
      secciones={S}
    >
      <Seccion id="dictado" n={1} titulo="Cómo funciona el dictado">
        <P>
          Al dictar, el <B>reconocimiento de voz lo hace tu navegador</B> (Chrome, Safari, etc.) y entrega un texto que puedes corregir. En algunos navegadores ese reconocimiento envía el audio a un servicio remoto del propio navegador, bajo la política de privacidad de su fabricante. Si no quieres usarlo, puedes escribir el trabajo en el mismo recuadro: todo funciona igual. {LEGAL.producto} no recibe ni guarda tu audio.
        </P>
      </Seccion>

      <Seccion id="interprete" n={2} titulo="Cómo se arma la cotización">
        <P>
          {ia?.activo
            ? `El texto se envía a un proveedor de inteligencia artificial (${ia.ubicacion}) que lo organiza en ítems, cantidades y precios usando tu lista de precios como única referencia.`
            : 'El texto se interpreta dentro de la propia aplicación con reglas locales, sin enviarlo a un servicio de inteligencia artificial externo: busca coincidencias con los nombres de tu lista de precios, entiende cantidades en cifras o palabras y detecta «mano de obra».'}
        </P>
        <Lista
          items={[
            <>
              <B>No inventa precios ni ítems:</B> solo usa los de tu lista. Lo que no reconoce o es ambiguo se te muestra aparte para que lo resuelvas (agregarle un precio, elegir uno de tu lista o ignorarlo).
            </>,
            'No toma decisiones por ti ni produce efectos legales por sí misma: es una ayuda para escribir más rápido.',
          ]}
        />
      </Seccion>

      <Seccion id="revision" n={3} titulo="Siempre revisas tú">
        <P>
          Antes de crear la cotización ves cada ítem con su cantidad y precio, puedes editarlos, agregar o quitar, y debes confirmar. <B>Nada se crea ni se comparte sin tu confirmación explícita.</B> El seguimiento por WhatsApp lo envías tú desde tu cuenta; la app solo prepara el texto.
        </P>
      </Seccion>

      <Seccion id="datos" n={4} titulo="Qué pasa con tu voz y tus datos">
        <Lista
          items={[
            'No guardamos grabaciones de tu voz.',
            'Guardamos el texto de la cotización que tú confirmas, como parte de tu historial.',
            ia?.activo
              ? 'El proveedor de IA recibe únicamente el texto dictado y la lista de precios necesaria para interpretarlo, bajo contrato de tratamiento de datos; no lo usamos para entrenar modelos propios.'
              : 'No enviamos tus textos a proveedores de IA externos.',
          ]}
        />
        <P>Más detalles en la <Link className="underline" href="/privacidad">Política de Privacidad</Link>.</P>
      </Seccion>

      <Seccion id="limites" n={5} titulo="Límites">
        <Nota>
          El dictado y la interpretación pueden equivocarse (ruido, acentos, nombres parecidos). Eres responsable de revisar lo que confirmas. {LEGAL.producto} no da asesoría contable, tributaria ni jurídica, y no está pensado para decisiones de salud, seguridad de las personas ni de crédito.
        </Nota>
        <P>Si detectas un error o un comportamiento inesperado, escríbenos a <Correo valor={LEGAL.operador.correoSoporte} />.</P>
      </Seccion>
    </PaginaLegal>
  );
}
