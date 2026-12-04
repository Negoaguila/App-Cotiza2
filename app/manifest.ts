import type { MetadataRoute } from 'next';
import { NOMBRE_APP } from '@/lib/plantilla';
import { COLOR_FONDO } from '@/lib/tokens';

// Manifest de la app instalable: nombre e idioma salen de lib/plantilla.ts y del tema de lib/tokens.ts.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${NOMBRE_APP} — Dicta el trabajo, manda la cotización`,
    short_name: NOMBRE_APP,
    description: 'Dicta el trabajo y manda la cotización por WhatsApp.',
    start_url: '/',
    display: 'standalone',
    lang: 'es',
    background_color: COLOR_FONDO.claro,
    theme_color: COLOR_FONDO.claro,
    // El PNG de 192 y 512 px hace falta para instalar la app en Android; el SVG sirve al resto.
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
