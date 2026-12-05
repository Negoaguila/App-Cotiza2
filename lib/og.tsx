// Imagen para compartir el enlace (WhatsApp, redes), compartida por opengraph-image y twitter-image.
// Se genera en el build con las mismas tipografías de la app (app/fonts). Quien compre la plantilla:
// cambia los textos y colores, o reemplaza las dos rutas por su propia imagen 1200×630.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { NOMBRE_APP } from './plantilla';

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = `${NOMBRE_APP}: dicta el trabajo y manda la cotización`;

const PAPEL = '#F6F1E9';
const TINTA = '#1B1713';
const NARANJA = '#E8590C';
const NARANJA_TEXTO = '#B8400B';
const GRIS = '#5A5148';

export async function imagenOg() {
  const [display, cuerpo] = await Promise.all([
    readFile(join(process.cwd(), 'app/fonts/BigShoulders-ExtraBold.woff')),
    readFile(join(process.cwd(), 'app/fonts/Barlow-SemiBold.woff')),
  ]);
  const cuadricula = 'rgba(27,23,19,0.055)';
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          background: PAPEL,
          backgroundImage: `linear-gradient(${cuadricula} 1px, transparent 1px), linear-gradient(90deg, ${cuadricula} 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
          color: TINTA,
        }}
      >
        <div style={{ width: 28, height: '100%', background: NARANJA, display: 'flex' }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 80px', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <svg width="68" height="68" viewBox="0 0 64 64">
              <rect x="2.5" y="2.5" width="59" height="59" rx="15" fill={PAPEL} stroke={TINTA} strokeWidth="3.5" />
              <path d="M17.5 9.5h17L47 22v26.5a3 3 0 0 1-3 3H17.5a3 3 0 0 1-3-3v-36a3 3 0 0 1 3-3z" fill="none" stroke={TINTA} strokeWidth="3.2" strokeLinejoin="round" />
              <path d="M35.5 12.5v7.5a2 2 0 0 0 2 2h7.5z" fill={NARANJA} />
              <path d="M20.5 19h10.5M20.5 25.5h10.5" stroke={TINTA} strokeWidth="3.6" strokeLinecap="round" />
              <path d="M23.5 28 9 47.5h12L15 57.5 35.5 36.5H25.5L32 28z" fill={NARANJA} stroke={PAPEL} strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="44.5" cy="46" r="11" fill={TINTA} stroke={PAPEL} strokeWidth="2.5" />
              <path d="M39.3 46.3l3.6 3.6 6.8-7" fill="none" stroke={PAPEL} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{ display: 'flex', alignItems: 'flex-end', marginLeft: 22, fontFamily: 'Display', fontSize: 66, lineHeight: 1, letterSpacing: 1 }}>
              <span style={{ display: 'flex', marginBottom: 1 }}>{NOMBRE_APP.toUpperCase()}</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 44, fontFamily: 'Display', fontSize: 104, lineHeight: 1 }}>
            <span style={{ display: 'flex' }}>TERMINAS EL TRABAJO.</span>
            <span style={{ display: 'flex', color: NARANJA_TEXTO }}>LA COTIZACIÓN YA SALIÓ.</span>
          </div>
          <div style={{ display: 'flex', marginTop: 34, fontFamily: 'Cuerpo', fontSize: 38, color: GRIS }}>
            Dicta lo que hiciste; el Parte de Voz la arma con tus precios.
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Display', data: display, weight: 800, style: 'normal' },
        { name: 'Cuerpo', data: cuerpo, weight: 600, style: 'normal' },
      ],
    },
  );
}
