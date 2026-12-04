// El documento que recibe el cliente final: se ve igual en pantalla y al
// imprimir ("Guardar como PDF"). Logo y color del negocio, datos del cliente,
// tabla clara, total destacado, vigencia, notas y términos cortos. Es una
// COTIZACIÓN (o cuenta de cobro), nunca una factura.
//
// Tres estilos (Ajustes.plantillaDoc): clásica, taller y minimal. Comparten los mismos datos;
// solo cambia la presentación. El sello de estado es solo de pantalla (no se imprime).

import { NOMBRE_APP, PIE_HECHA_CON, formatearMoneda, plantillaValida, textoSobre, type Ajustes } from '@/lib/plantilla';
import type { Cotizacion } from '@/lib/appData';

export interface PropsDocumento {
  cotizacion: Pick<
    Cotizacion,
    'numero' | 'clienteNombre' | 'items' | 'subtotal' | 'impuestoNombre' | 'impuestoTasa' | 'impuesto' | 'total' | 'moneda' | 'notas' | 'vigenciaISO' | 'fechaISO'
  >;
  negocio: string;
  oficio?: string;
  correo?: string;
  clienteTelefono?: string;
  ajustes: Pick<Ajustes, 'logo' | 'colorMarca' | 'telefonoNegocio' | 'terminos' | 'locale' | 'plantillaDoc'>;
  /** Sello visible solo en pantalla, para que quien cotiza vea el estado de un vistazo. */
  sello?: 'aceptada' | 'cobrada';
}

const cutTotal = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))' } as const;

export function DocumentoCotizacion({ cotizacion: c, negocio, oficio, correo, clienteTelefono, ajustes, sello }: PropsDocumento) {
  const t = plantillaValida(ajustes.plantillaDoc);
  const dinero = (v: number) => formatearMoneda(v, { moneda: c.moneda, locale: ajustes.locale });
  const fecha = (iso: string) => new Date(iso).toLocaleDateString(ajustes.locale, { day: 'numeric', month: 'long', year: 'numeric' });
  const contacto = [oficio, ajustes.telefonoNegocio, correo].filter(Boolean);
  const sobreMarca = textoSobre(ajustes.colorMarca);
  const marcaOscura = 'color-mix(in oklab, var(--d-brand) 72%, #000000)';

  // Sello de estado: dentro del encabezado (en flujo), así nunca tapa datos del documento. Solo en pantalla.
  const selloEl = sello && (
    <p
      aria-hidden="true"
      className="mt-1 inline-block -rotate-[5deg] border-2 bg-white/80 px-2 py-0.5 text-[16px] font-extrabold uppercase leading-none tracking-[0.06em] print:hidden [font-family:var(--font-display)]"
      style={{ color: sello === 'cobrada' ? '#1e7a44' : marcaOscura, borderColor: sello === 'cobrada' ? '#1e7a44' : marcaOscura }}
    >
      {sello === 'cobrada' ? 'Cobrada' : 'Aceptada'}
    </p>
  );

  const logo = ajustes.logo && (
    <img src={ajustes.logo} alt={`Logo de ${negocio}`} className="max-h-12 w-auto max-w-[96px] shrink-0 object-contain" />
  );
  const datosNegocio = (color?: string, mutedColor?: string) => (
    <div className="min-w-0">
      <p className="text-balance text-[18px] font-bold uppercase leading-tight [font-family:var(--font-display)]" style={{ color }}>{negocio}</p>
      {contacto.length > 0 && <p className="mt-0.5 text-[12px] leading-snug" style={{ color: mutedColor ?? 'var(--d-muted)' }}>{contacto.join(' · ')}</p>}
    </div>
  );

  return (
    <article
      data-plantilla={t}
      className="documento overflow-hidden shadow-[0_12px_32px_-12px_rgb(0_0_0/0.6)]"
      style={{ ['--d-brand' as string]: ajustes.colorMarca }}
      aria-label={`Cotización ${c.numero} para ${c.clienteNombre}`}
    >
      {t === 'clasica' && <div aria-hidden="true" className="h-2" style={{ background: 'var(--d-brand)' }} />}

      {t === 'taller' ? (
        <header className="flex items-center justify-between gap-4 px-5 py-4" style={{ background: 'var(--d-brand)', color: sobreMarca }}>
          <div className="flex min-w-0 items-center gap-3">
            {ajustes.logo && <span className="flex shrink-0 items-center rounded-[6px] bg-white p-1.5">{logo}</span>}
            {datosNegocio(sobreMarca, sobreMarca)}
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] opacity-80">Cotización</p>
            <p className="text-[22px] font-bold tabular-nums [font-family:var(--font-display)]">{c.numero}</p>
            {selloEl}
          </div>
        </header>
      ) : null}

      <div className="px-4 pb-6 pt-5 sm:px-5">
        {t !== 'taller' && (
          <header className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {logo}
              {datosNegocio()}
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[12px] font-bold uppercase tracking-[0.08em]" style={{ color: marcaOscura }}>Cotización</p>
              <p className="text-[18px] font-bold tabular-nums [font-family:var(--font-display)]">{c.numero}</p>
              {selloEl}
            </div>
          </header>
        )}

        <section
          className={`grid grid-cols-2 gap-4 text-[16px] ${t === 'taller' ? 'mt-0 px-5 py-4' : t === 'minimal' ? 'mt-8 pb-2' : 'mt-5 border-y py-4'}`}
          style={t === 'taller' ? { background: 'var(--d-soft)', margin: '-1.25rem -1.25rem 0', marginBottom: 0 } : t === 'minimal' ? undefined : { borderColor: 'var(--d-line)' }}
        >
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] [color:var(--d-muted)]">Para</p>
            <p className="mt-1 font-semibold">{c.clienteNombre}</p>
            {clienteTelefono && <p className="[color:var(--d-muted)]">{clienteTelefono}</p>}
          </div>
          <div className="text-right">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] [color:var(--d-muted)]">Fecha</p>
            <p className="mt-1 font-semibold">{fecha(c.fechaISO)}</p>
            <p className="[color:var(--d-muted)]">Válida hasta el {fecha(c.vigenciaISO)}</p>
          </div>
        </section>

        {/* En teléfonos muy estrechos la tabla puede pasar del ancho: se desplaza dentro del documento en vez de cortar cifras. */}
        <div className="overflow-x-auto">
        <table className={`${t === 'taller' ? 'mt-6' : 'mt-4'} w-full border-collapse text-[16px]`}>
          <thead>
            <tr className="text-left text-[12px] font-bold uppercase tracking-[0.06em] [color:var(--d-muted)]" style={t === 'taller' ? { borderBottom: '2px solid var(--d-brand)' } : t === 'clasica' ? { background: 'var(--d-soft)' } : { borderBottom: '1px solid var(--d-line)' }}>
              <th scope="col" className={`pb-2 font-bold ${t === 'clasica' ? 'pl-2 pt-2' : ''}`}>Descripción</th>
              <th scope="col" className={`pb-2 text-right font-bold ${t === 'clasica' ? 'pt-2' : ''}`}>Cant.</th>
              <th scope="col" className={`pb-2 pl-2 text-right font-bold sm:pl-3 ${t === 'clasica' ? 'pt-2' : ''}`}>Precio</th>
              <th scope="col" className={`pb-2 pl-2 text-right font-bold sm:pl-3 ${t === 'clasica' ? 'pt-2 pr-2' : ''}`}>Importe</th>
            </tr>
          </thead>
          <tbody>
            {c.items.map((it, i) => (
              <tr
                key={i}
                className={`align-top ${t === 'taller' || t === 'minimal' ? '' : 'border-t'}`}
                style={t === 'taller' ? { background: i % 2 ? 'var(--d-soft)' : undefined } : t === 'minimal' ? undefined : { borderColor: 'var(--d-line)' }}
              >
                <td className={`${t === 'minimal' ? 'py-3.5' : 'py-2.5'} pr-2 font-medium ${t === 'taller' || t === 'clasica' ? 'pl-2' : ''}`}>{it.nombre}</td>
                <td className="py-2.5 text-right tabular-nums">{it.cantidad}</td>
                <td className="py-2.5 pl-2 text-right tabular-nums [color:var(--d-muted)] sm:pl-3">{dinero(it.precio)}</td>
                <td className={`py-2.5 pl-2 text-right font-semibold tabular-nums sm:pl-3 ${t === 'taller' || t === 'clasica' ? 'pr-2' : ''}`}>{dinero(it.cantidad * it.precio)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        {c.impuestoTasa > 0 && (
          <dl className="mt-3 ml-auto flex max-w-[260px] flex-col gap-1 border-t pt-3 text-[16px]" style={{ borderColor: 'var(--d-line)' }}>
            <div className="flex justify-between"><dt className="[color:var(--d-muted)]">Subtotal</dt><dd className="tabular-nums">{dinero(c.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="[color:var(--d-muted)]">{c.impuestoNombre} ({c.impuestoTasa}%)</dt><dd className="tabular-nums">{dinero(c.impuesto)}</dd></div>
          </dl>
        )}

        {t === 'minimal' ? (
          <div className="mt-5 flex items-baseline justify-between gap-3 border-b-[3px] pb-2" style={{ borderColor: 'var(--d-brand)' }}>
            <span className="text-[12px] font-bold uppercase tracking-[0.1em] [color:var(--d-muted)]">Total</span>
            <span className="text-[36px] font-bold leading-none tabular-nums [font-family:var(--font-display)]">{dinero(c.total)}</span>
          </div>
        ) : (
          <div
            className="mt-4 flex items-center justify-between gap-3 px-4 py-3"
            style={{ background: 'var(--d-brand)', color: sobreMarca, ...(t === 'taller' ? cutTotal : null) }}
          >
            <span className="text-[16px] font-bold uppercase tracking-[0.08em]">Total</span>
            <span className="text-[28px] font-bold leading-none tabular-nums [font-family:var(--font-display)]">{dinero(c.total)}</span>
          </div>
        )}

        {c.notas && (
          <section className="mt-5">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] [color:var(--d-muted)]">Notas</p>
            <p className="mt-1 whitespace-pre-line text-[16px] leading-snug">{c.notas}</p>
          </section>
        )}

        <p className="mt-5 text-[11px] leading-snug [color:var(--d-muted)]">{ajustes.terminos}</p>

        {PIE_HECHA_CON.activo && (
          <p className="mt-4 border-t pt-3 text-center text-[11px] [color:var(--d-muted)]" style={{ borderColor: 'var(--d-line)' }}>
            {PIE_HECHA_CON.texto || NOMBRE_APP}
          </p>
        )}
      </div>
    </article>
  );
}
