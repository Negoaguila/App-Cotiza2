'use client';

// Momento para compartir de la cotización lista. Opt-in: no se crea nada hasta que la persona pulsa.
// La tarjeta lleva la marca del negocio y un mensaje genérico; no lleva cifras, clientes ni teléfonos.
// La imagen se arma en /api/tarjeta-cotizacion. Compartir usa navigator.share cuando existe; si no,
// hay botones para descargar la imagen y copiar el enlace de la app.

import { useEffect, useRef, useState } from 'react';
import { Download, ImagePlus, Link2, Share2 } from 'lucide-react';
import { haptico } from '@/lib/sensacion';
import { MensajeError } from '@/components/app/Ui';

const TEXTO_INICIAL = 'Ya tengo lista mi cotización. Si tienes dudas, escríbeme.';
const cutCorner = { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 18px 100%, 0 calc(100% - 18px))' } as const;

interface Props {
  negocio: string;
  oficio: string;
  logo?: string;
  colorMarca?: string;
}

export function TarjetaParaCompartir({ negocio, oficio, logo, colorMarca }: Props) {
  const [estado, setEstado] = useState<'inicial' | 'creando' | 'lista' | 'error'>('inicial');
  const [imagen, setImagen] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [texto, setTexto] = useState(TEXTO_INICIAL);
  const [aviso, setAviso] = useState('');
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  async function crear() {
    setEstado('creando');
    setAviso('');
    try {
      const respuesta = await fetch('/api/tarjeta-cotizacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ negocio, oficio, logo, colorMarca }),
      });
      if (!respuesta.ok) throw new Error('respuesta no válida');
      const blob = await respuesta.blob();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const nueva = URL.createObjectURL(blob);
      urlRef.current = nueva;
      setImagen(blob);
      setUrl(nueva);
      setEstado('lista');
    } catch {
      setEstado('error');
    }
  }

  async function compartir() {
    const datos: ShareData = { title: 'Mi cotización', text: texto };
    if (imagen) {
      const archivo = new File([imagen], 'cotizacion-lista.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [archivo] })) datos.files = [archivo];
    }
    if (typeof navigator.share !== 'function') {
      setAviso('Tu navegador no comparte directo. Descarga la imagen y envíala tú.');
      return;
    }
    try {
      await navigator.share(datos);
      haptico('ok');
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setAviso('No pudimos compartir. Descarga la imagen y envíala tú.');
    }
  }

  function descargar() {
    if (!url) return;
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'cotizacion-lista.png';
    enlace.click();
    setAviso('Imagen descargada.');
  }

  async function copiarEnlace() {
    const enlace = window.location.origin;
    try {
      await navigator.clipboard.writeText(enlace);
      setAviso('Enlace copiado.');
    } catch {
      setAviso(`No pudimos copiarlo. Escríbelo tú: ${enlace}`);
    }
  }

  return (
    <section aria-labelledby="tarjeta-titulo" className="tarjeta mt-4 p-4 print:hidden" style={cutCorner}>
      <h2 id="tarjeta-titulo" className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
        Tarjeta para compartir
      </h2>

      {estado === 'inicial' && (
        <>
          <button
            type="button"
            onClick={crear}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[color-mix(in_oklab,var(--text-primary)_35%,transparent)] text-[16px] font-semibold [touch-action:manipulation]"
          >
            <ImagePlus size={18} aria-hidden="true" />
            Crear tarjeta
          </button>
          <p className="mt-2 text-[16px] leading-snug text-[var(--text-secondary)]">
            Se crea solo cuando la pides. Muestra el nombre y el logo de tu negocio. No lleva clientes, cifras ni teléfonos.
          </p>
        </>
      )}

      {estado === 'creando' && (
        <div className="mt-3">
          <div aria-hidden="true" className="w-full animate-pulse rounded-[var(--radius-card)] bg-[var(--surface-2)] motion-reduce:animate-none" style={{ aspectRatio: '4 / 5' }} />
          <p role="status" className="mt-2 text-center text-[16px] text-[var(--text-secondary)]">Armando la tarjeta…</p>
        </div>
      )}

      {estado === 'error' && (
        <MensajeError texto="No pudimos crear la tarjeta. Revisa tu conexión e inténtalo otra vez." onReintentar={crear} />
      )}

      {estado === 'lista' && url && (
        <div className="mt-3 flex flex-col gap-3">
          <img
            src={url}
            alt={`Tarjeta de cotización lista de ${negocio}`}
            className="w-full rounded-[var(--radius-card)] shadow-[var(--elev-2)]"
            style={{ aspectRatio: '4 / 5' }}
          />
          <div className="flex flex-col gap-2">
            <label htmlFor="tarjeta-texto" className="text-[16px] font-medium text-[var(--text-secondary)]">
              Texto para compartir (puedes editarlo)
            </label>
            <textarea
              id="tarjeta-texto"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={2}
              maxLength={280}
              className="w-full resize-none rounded-[var(--radius-button)] border border-[color-mix(in_oklab,var(--text-tertiary)_35%,transparent)] bg-[var(--bg)] p-3 text-[16px] leading-snug outline-none focus-visible:border-[var(--accent)]"
            />
          </div>
          <button
            type="button"
            onClick={compartir}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--accent)] text-[16px] font-semibold text-[var(--on-accent)] [touch-action:manipulation]"
          >
            <Share2 size={18} aria-hidden="true" />
            Compartir
          </button>
          <button
            type="button"
            onClick={descargar}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[color-mix(in_oklab,var(--text-primary)_35%,transparent)] text-[16px] font-semibold [touch-action:manipulation]"
          >
            <Download size={16} aria-hidden="true" />
            Descargar imagen
          </button>
          <button
            type="button"
            onClick={copiarEnlace}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[color-mix(in_oklab,var(--text-primary)_35%,transparent)] text-[16px] font-semibold [touch-action:manipulation]"
          >
            <Link2 size={16} aria-hidden="true" />
            Copiar enlace
          </button>
          <p className="text-[16px] leading-snug text-[var(--text-secondary)]">
            La imagen se arma en el servidor de la app con el nombre y el logo de tu negocio. Nada se publica hasta que tú lo compartas.
          </p>
        </div>
      )}

      {aviso && (
        <p role="status" aria-live="polite" className="mt-3 text-[16px] leading-snug text-[var(--text-secondary)]">
          {aviso}
        </p>
      )}
    </section>
  );
}
