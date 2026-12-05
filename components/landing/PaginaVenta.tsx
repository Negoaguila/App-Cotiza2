'use client';

// Página de ventas de Cotivak — 10 secciones,
// compuestas desde el kit de components/landing/. La usan la portada (/) y las páginas por
// oficio (/electricistas, /plomeros, /pintores): con `oficioSlug` cambian el título, las escenas,
// las capturas y el ejemplo, y el CTA lleva el oficio al registro para dejarlo marcado.
// Copy marcado de cada sección.
// Modelo de monetización: onboarding-first REGISTRADO → el CTA lleva
// al registro gratis, nunca al checkout de Hotmart desde el hero.

import { useEffect, useState } from 'react';
import { MessageSquareText, FileText, Clock3, Calculator, Gift, ShieldCheck, CreditCard } from 'lucide-react';
import { Hero } from '@/components/landing/Hero';
import { CapturaRecibo } from '@/components/landing/CapturaRecibo';
import { Problema } from '@/components/landing/Problema';
import { Solucion } from '@/components/landing/Solucion';
import { AppPorDentro } from '@/components/landing/AppPorDentro';
import { Oferta } from '@/components/landing/Oferta';
import { Garantia } from '@/components/landing/Garantia';
import { Faq } from '@/components/landing/Faq';
import { CtaFinal } from '@/components/landing/CtaFinal';
import { FooterLegal } from '@/components/landing/FooterLegal';
import { StickyCtaMobile } from '@/components/landing/ui';
import { LEGAL, correoPublico } from '@/lib/legal';
import { AHORRO_ANUAL, CUPO_GRATIS, GARANTIA_DIAS, MENSUAL_POR_ANO, NOMBRE_APP, PLANES, PRUEBA_DIAS, USD, formatearMoneda } from '@/lib/plantilla';
import { OFICIOS_VENTA, ejemploDeOficio, oficioVenta } from '@/lib/oficiosVenta';
import { esPlanVisto, getPlanVisto, recordarOrigenDeLaUrl, setPlanVisto, type PlanVisto } from '@/lib/demoSession';

// Modelo onboarding-first REGISTRADO: el free
// tier (3 cotizaciones/mes) exige cuenta desde el inicio para persistir lista de
// precios, clientes e historial. El pago se cierra después, en el paywall in-app.
const CTA_LABEL = 'Armar mi primera cotización';

const ESCENAS_GENERALES: [string, string, string, string] = [
  'Terminas la visita y piensas: «la cotizo después».',
  'Mandas un texto suelto. El otro manda un PDF con logo.',
  'El cliente no contesta y se te olvida seguirlo.',
  '¿Cobraste lo mismo la última vez? Inventas el precio otra vez.',
];

export function PaginaVenta({ oficioSlug }: { oficioSlug?: string }) {
  // La portada muestra las capturas del primer oficio (electricista); cada página de oficio, las suyas.
  const oficio = oficioSlug ? oficioVenta(oficioSlug) : null;
  const capturas = oficio ?? OFICIOS_VENTA[0];
  // Cifra de la captura del héroe: el total del trabajo de ejemplo que se ve en esa captura
  // (scripts/capturas-landing.mjs lo arma con los mismos conceptos de lib/trabajos.ts). No es un dato inventado.
  const ejemplo = ejemploDeOficio(capturas);

  // Plan que la persona estaba viendo: viene de ?plan= o del último plan al que
  // le dio clic. "Entrar" y los CTA generales lo conservan hasta el paywall.
  const [plan, setPlan] = useState<PlanVisto>('anual');
  useEffect(() => {
    const url = new URLSearchParams(window.location.search).get('plan');
    const inicial = esPlanVisto(url) ? url : getPlanVisto();
    if (inicial) setPlan(inicial);
    recordarOrigenDeLaUrl();
  }, []);
  const CTA_HREF = `/registro?plan=${plan}${oficio ? `&oficio=${oficio.oficio}` : ''}`;

  function recordarPlanClicado(e: React.MouseEvent) {
    const href = (e.target as HTMLElement).closest('a')?.getAttribute('href') ?? '';
    const elegido = new URLSearchParams(href.split('?')[1] ?? '').get('plan');
    if (esPlanVisto(elegido)) {
      setPlanVisto(elegido);
      setPlan(elegido);
    }
  }

  return (
    // Barra fija inferior (StickyCtaMobile, solo móvil): alto = borde 1 px + pt-2 8 px + botón 64 px + safe-area o 12 px + 16 px de aire.
    <div className="min-h-dvh bg-[var(--bg)] pb-[calc(89px+max(12px,env(safe-area-inset-bottom)))] text-[var(--text-primary)] [font-family:var(--font-body)] md:pb-0">
      {/* 1. HERO — la escena exacta del dolor (terminas, manos sucias, afán) y su desenlace */}
      <Hero
        appName={NOMBRE_APP}
        loginHref={`/entrar?plan=${plan}`}
        paraQuien={oficio?.paraQuien ?? 'Para electricistas, plomeros, pintores y negocios de servicios'}
        h1Marked={oficio?.h1Marked ?? 'Cotiza el trabajo [acento]antes de irte.[/acento]'}
        subtitleMarked={oficio?.subtitleMarked ?? 'Dicta el trabajo: la app arma tu cotización con [b]tus precios.[/b] Tú revisas.'}
        ctaLabel={CTA_LABEL}
        ctaId="cta-hero"
        ctaHref={CTA_HREF}
        socialProof={
          <ul className="flex flex-wrap justify-center gap-1.5 md:justify-start">
            {[
              { icon: Gift, texto: `${CUPO_GRATIS} gratis` },
              { icon: CreditCard, texto: 'Plan gratis sin tarjeta' },
              // La garantía se configura en Hotmart; la cifra sale de GARANTIA_DIAS (lib/plantilla.ts).
              { icon: ShieldCheck, texto: `Garantía de ${GARANTIA_DIAS} días` },
            ].map(({ icon: Icono, texto }) => (
              <li key={texto} className="flex min-h-8 items-center gap-1 whitespace-nowrap rounded-full border border-[color-mix(in_oklab,var(--accent)_28%,transparent)] bg-[var(--chip-bg)] px-2.5 text-[16px] font-medium text-[var(--text-primary)]">
                <Icono size={16} className="text-[var(--accent-text)]" aria-hidden="true" />
                {texto}
              </li>
            ))}
          </ul>
        }
        visualConMarcoPropio
        visual={
          <CapturaRecibo
            src={`/capturas/hoy-heroe-${capturas.slug}.webp`}
            alt={`Pantalla principal de la app ${NOMBRE_APP}`}
            etiquetaTotal="Total"
            total={formatearMoneda(ejemplo.total)}
            estado="Enviada"
            detalle="COT-0001 · Doña Rosa"
          />
        }
      />

      {/* 2. PROBLEMA — el golpe + 4 escenas (antes eran 3 secciones que repetían lo mismo) */}
      <Problema
        titulo="El «después lo hago» es donde [acento]se muere el trabajo[/acento]"
        preguntas={[Clock3, FileText, MessageSquareText, Calculator].map((icon, i) => ({
          icon,
          textoMarked: (oficio?.escenas ?? ESCENAS_GENERALES)[i],
        }))}
      />

      {/* 4. SOLUCIÓN — mecanismo bautizado: el Parte de Voz */}
      <Solucion
        tituloMarked="De lo que dictas a [acento]una cotización lista[/acento]"
        mecanismo="Parte de Voz: dictado con tus precios"
        bigIdeaMarked="El Parte de Voz cruza lo que dictas con tu lista de precios. [b]Tú revisas y compartes el resultado.[/b]"
        pasos={[
          { titulo: 'Dictas', detalle: 'Dices lo que hiciste, como se lo contarías a un ayudante.' },
          { titulo: 'La app prepara', detalle: 'Cruza tus palabras con tu lista de precios. Nunca inventa uno.' },
          { titulo: 'Revisas y mandas', detalle: 'Ves cada ítem, ajustas y la mandas en PDF con tu marca.' },
        ]}
        antesDespues={{
          labelAntes: 'Antes',
          antes: 'Un mensaje escrito a mano, sin logo ni orden.',
          labelDespues: 'Después',
          despues: 'Una cotización en PDF con tu marca, lista para WhatsApp.',
        }}
      />

      {/* 5. LA APP POR DENTRO — capturas REALES de la app funcionando (datos semilla) */}
      <AppPorDentro
        tituloMarked="Tu negocio, [acento]de un vistazo[/acento]"
        frames={[
          { label: 'Dictas y revisas antes de crear', src: `/capturas/revision-${capturas.slug}.png`, alt: `Pantalla de revisión de una cotización de ${ejemplo.nombre.toLowerCase()}: ítems con cantidad y precio, y total en vivo` },
          { label: 'Tu cotización, lista para el cliente', src: `/capturas/cotizacion-${capturas.slug}.png`, alt: `Cotización de ${ejemplo.nombre.toLowerCase()} con tabla, impuesto y total` },
          { label: 'Sabes a quién darle seguimiento', src: `/capturas/hoy-${capturas.slug}.png`, alt: 'Pantalla Hoy: por cobrar, cotizado del mes y cotizaciones para seguir' },
          { label: 'Tu marca, tu color, tu logo', src: '/capturas/negocio.png', alt: 'Pantalla Negocio con nombre, oficio, color y logo del negocio' },
        ]}
        ctaLabel={CTA_LABEL}
        ctaId="cta-producto"
        ctaHref={CTA_HREF}
      />

      {/* 6. OFERTA — free tier permanente y prueba de PRUEBA_DIAS días en los planes pagos, anual primero */}
      <div onClickCapture={recordarPlanClicado}>
        <Oferta
          tituloMarked={`Gratis para empezar. [acento]${USD(PLANES.anual.mes)}/mes[/acento] si te sirve`}
          trialDias={PRUEBA_DIAS || undefined}
          garantiaCorta={`Garantía de ${GARANTIA_DIAS} días`}
          anual={{
            nombre: 'Anual',
            badge: 'MÁS AHORRO',
            precioMes: USD(PLANES.anual.mes),
            totalAnual: `Un solo pago de ${USD(PLANES.anual.ano)} al año. Mes a mes serían ${USD(MENSUAL_POR_ANO)}.`,
            ahorro: `${PLANES.anual.mesesGratis} meses gratis: ahorras ${USD(AHORRO_ANUAL)}`,
            ctaLabel: 'Empezar con el plan anual',
            ctaHref: `/registro?plan=anual${oficio ? `&oficio=${oficio.oficio}` : ''}`,
            ctaId: 'cta-plan-anual',
            features: [
              'Cotizaciones sin límite, dictadas o escritas',
              'Tu logo y tu color en cada cotización',
              'Seguimiento con mensaje listo para WhatsApp',
              'Historial y cuánto te debe cada cliente',
            ],
          }}
          mensual={{
            nombre: 'Mensual',
            precioMes: USD(PLANES.mensual.mes),
            ctaLabel: 'Empezar con el plan mensual',
            ctaHref: `/registro?plan=mensual${oficio ? `&oficio=${oficio.oficio}` : ''}`,
            ctaId: 'cta-plan-mensual',
            features: [
              'Cotizaciones sin límite, dictadas o escritas',
              'Tu logo y tu color en cada cotización',
              'Seguimiento con mensaje listo para WhatsApp',
              'Historial y cuánto te debe cada cliente',
            ],
          }}
        />
      </div>

      {/* 7. GARANTÍA — nombre propio + piso Hotmart (días: GARANTIA_DIAS en lib/plantilla.ts) */}
      <Garantia
        nombre="La garantía de devolución"
        condicionMarked={`Si en tus primeros ${GARANTIA_DIAS} días el plan no te sirve, pides la devolución en Hotmart. [b]No necesitas dar motivo.[/b]`}
      />

      {/* 8. FAQ — objeciones reales; la de precio va primera y abierta. */}
      <Faq
        id="preguntas"
        abiertoInicial={0}
        items={[
          {
            pregunta: '¿Es caro para lo que gano por trabajo?',
            respuestaMarked: `Con el precio mensual, menos de ${USD(PLANES.mensual.diaTope)} al día. [b]Compáralo con lo que te deja un solo trabajo.[/b] Y empiezas gratis.`,
          },
          {
            pregunta: '¿Y si entiende mal lo que digo?',
            respuestaMarked: 'Antes de crear nada ves cada ítem con su cantidad y precio, y lo corriges ahí mismo. [b]Nada se manda sin tu OK.[/b]',
          },
          {
            pregunta: '¿Y si no me sirve?',
            respuestaMarked: `Pides la devolución dentro de los primeros ${GARANTIA_DIAS} días desde tu primer pago, desde tu compra en Hotmart. [b]No necesitas dar motivo.[/b]`,
          },
          {
            pregunta: `¿La prueba de ${PRUEBA_DIAS} días pide tarjeta?`,
            respuestaMarked: `Sí: los planes pagos se activan en Hotmart, que pide tu tarjeta, y el primer cobro llega al terminar los ${PRUEBA_DIAS} días. [b]Si solo quieres probar, el plan gratis no pide tarjeta.[/b]`,
          },
          {
            pregunta: '¿Dónde quedan mis clientes y mis cotizaciones?',
            respuestaMarked: 'En el navegador de este teléfono o computador, y puedes descargarlos desde Negocio. [b]Los pagos los procesa Hotmart; la app no pide tu tarjeta.[/b]',
          },
          {
            pregunta: '¿Necesito saber de tecnología?',
            respuestaMarked: 'No. Dictas como si le hablaras a un ayudante. [b]Solo confirmas lo que se arma.[/b]',
          },
          {
            pregunta: 'Ya probé un programa de contabilidad y era muy complicado. ¿Esto es distinto?',
            respuestaMarked: `Sí. ${NOMBRE_APP} solo cotiza. [b]No es contabilidad ni facturación electrónica.[/b]`,
          },
          {
            pregunta: '¿Y si mi celular no deja dictar?',
            respuestaMarked: 'Escribes lo mismo en un recuadro y se arma igual. [b]El dictado depende de tu navegador.[/b]',
          },
          {
            pregunta: '¿Reemplaza la factura electrónica de mi país?',
            respuestaMarked: 'No. Arma cotizaciones y cuentas de cobro, [b]no facturas electrónicas oficiales[/b] (SAT, SUNAT, DIAN, SII…). Cuando el cliente acepta, facturas como siempre.',
          },
        ]}
      />

      {/* 9. CTA FINAL — future pacing en presente */}
      <CtaFinal
        h2Marked="Cotiza [acento]antes de irte[/acento]"
        futurePacingMarked="Dicta o escribe el trabajo, revisa y manda el PDF con tu marca por WhatsApp."
        ctaLabel={CTA_LABEL}
        ctaId="cta-final-boton"
        ctaHref={CTA_HREF}
        recap={`${CUPO_GRATIS} cotizaciones gratis al mes, sin tarjeta · Garantía de ${GARANTIA_DIAS} días`}
      />

      {/* 10. FOOTER LEGAL */}
      <FooterLegal
        appName={NOMBRE_APP}
        soporteEmail={correoPublico(LEGAL.operador.correoSoporte)}
        enlaces={[
          { label: 'Privacidad', href: '/privacidad' },
          { label: 'Términos', href: '/terminos' },
          { label: 'Reembolsos', href: '/reembolsos' },
          { label: 'Cookies', href: '/cookies' },
          { label: 'Aviso de IA', href: '/aviso-ia' },
        ]}
      />

      <StickyCtaMobile labelComercial={CTA_LABEL} href={CTA_HREF} />
    </div>
  );
}
