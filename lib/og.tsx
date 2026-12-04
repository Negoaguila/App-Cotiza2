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
              <rect width="64" height="64" rx="14" fill={NARANJA} />
              <path d="M36 9 18 36h13l-4 19 19-27H33z" fill={TINTA} />
            </svg>
            <div style={{ display: 'flex', alignItems: 'flex-end', marginLeft: 22, fontFamily: 'Display', fontSize: 66, lineHeight: 1, letterSpacing: 1 }}>
              <span style={{ display: 'flex', marginBottom: 1 }}>COTIZA</span>
              <svg width="50" height="66" viewBox="0 0 36 46" style={{ marginLeft: -2 }}>
                <path d="M0 0h10l13.5 22h-9.5z" fill={TINTA} />
                <path d="M36 0H26L12.5 22H22z" fill={TINTA} />
                <path d="M12.5 20h11l-3.6 10.5H26L11.5 46l4-14.5H9.5z" fill={NARANJA} />
              </svg>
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
