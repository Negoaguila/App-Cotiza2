// Tarjeta 4:5 (1080×1350) para compartir una cotización lista. Se genera en el servidor con next/og.
// Lleva la marca del negocio (logo, nombre, color) y un mensaje genérico. NO lleva cifras, nombres de
// clientes, teléfonos, correos ni número de cotización. Solo se recibe lo que la persona elige compartir.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { NOMBRE_APP } from './plantilla';

export const TARJETA_SIZE = { width: 1080, height: 1350 };

const PAPEL = '#F6F1E9';
const TINTA = '#1B1713';
const NARANJA = '#E8590C';
const NARANJA_TEXTO = '#B8400B';
const GRIS = '#5A5148';
const CUADRICULA = 'rgba(27,23,19,0.055)';
const LINEA = 'rgba(27,23,19,0.16)';

export interface DatosTarjeta {
  negocio: string;
  oficio: string;
  /** Logo del negocio como data URL (PNG o JPEG). */
  logo?: string;
  /** Color de marca del negocio (#RRGGBB). */
  colorMarca: string;
}

/** Valida lo que llega del cliente. Devuelve null si no es un objeto. Los textos se recortan; el logo debe ser PNG o JPEG pequeño. */
export function sanearDatosTarjeta(cuerpo: unknown): DatosTarjeta | null {
  if (!cuerpo || typeof cuerpo !== 'object') return null;
  const c = cuerpo as Record<string, unknown>;
  const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const logo = typeof c.logo === 'string' && /^data:image\/(png|jpeg);base64,/.test(c.logo) && c.logo.length <= 300_000 ? c.logo : undefined;
  const color = typeof c.colorMarca === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.colorMarca) ? c.colorMarca : NARANJA;
  return { negocio: texto(c.negocio, 60) || 'Tu negocio', oficio: texto(c.oficio, 40), logo, colorMarca: color };
}

function Icono({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <rect x="2.5" y="2.5" width="59" height="59" rx="15" fill={PAPEL} stroke={TINTA} strokeWidth="3.5" />
      <path d="M17.5 9.5h17L47 22v26.5a3 3 0 0 1-3 3H17.5a3 3 0 0 1-3-3v-36a3 3 0 0 1 3-3z" fill="none" stroke={TINTA} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M35.5 12.5v7.5a2 2 0 0 0 2 2h7.5z" fill={NARANJA} />
      <path d="M20.5 19h10.5M20.5 25.5h10.5" stroke={TINTA} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M23.5 28 9 47.5h12L15 57.5 35.5 36.5H25.5L32 28z" fill={NARANJA} stroke={PAPEL} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="44.5" cy="46" r="11" fill={TINTA} stroke={PAPEL} strokeWidth="2.5" />
      <path d="M39.3 46.3l3.6 3.6 6.8-7" fill="none" stroke={PAPEL} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export async function imagenTarjetaCotizacion(datos: DatosTarjeta) {
  const [display, cuerpo] = await Promise.all([
    readFile(join(process.cwd(), 'app/fonts/BigShoulders-ExtraBold.woff')),
    readFile(join(process.cwd(), 'app/fonts/Barlow-SemiBold.woff')),
  ]);
  const cuadricula = CUADRICULA;
  // Nombres largos bajan de tamaño para no ocupar media tarjeta.
  const largo = datos.negocio.length;
  const tamanoNombre = largo > 24 ? 72 : largo > 14 ? 88 : 100;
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
          backgroundSize: '60px 60px',
          color: TINTA,
        }}
      >
        <div style={{ width: 36, height: '100%', background: datos.colorMarca, display: 'flex' }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, padding: '96px 96px 84px 96px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
            {datos.logo ? (
              <div style={{ display: 'flex', width: 184, height: 184, flexShrink: 0, background: '#FFFFFF', borderRadius: 24, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                <img src={datos.logo} alt="" style={{ maxWidth: 144, maxHeight: 144, objectFit: 'contain' }} />
              </div>
            ) : (
              <div style={{ display: 'flex', flexShrink: 0 }}>
                <Icono size={184} />
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <span style={{ display: 'flex', fontFamily: 'Display', fontSize: tamanoNombre, lineHeight: 0.95 }}>
                {datos.negocio.toLocaleUpperCase('es')}
              </span>
              {datos.oficio && (
                <span style={{ display: 'flex', marginTop: 20, fontFamily: 'Cuerpo', fontSize: 40, color: GRIS }}>{datos.oficio}</span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ display: 'flex', fontFamily: 'Display', fontSize: 150, lineHeight: 0.92 }}>COTIZACIÓN</span>
            <span style={{ display: 'flex', fontFamily: 'Display', fontSize: 150, lineHeight: 0.92, color: NARANJA_TEXTO }}>LISTA.</span>
            <span style={{ display: 'flex', marginTop: 48, fontFamily: 'Cuerpo', fontSize: 46, lineHeight: 1.3, color: GRIS }}>
              Ya la armé con mis precios. Lista para mandar.
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', height: 2, background: LINEA, marginBottom: 36 }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <div style={{ display: 'flex' }}>
                <Icono size={60} />
              </div>
              <span style={{ display: 'flex', fontFamily: 'Cuerpo', fontSize: 40, color: GRIS }}>Hecha con</span>
              <span style={{ display: 'flex', fontFamily: 'Display', fontSize: 52, lineHeight: 1 }}>{NOMBRE_APP.toLocaleUpperCase('es')}</span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...TARJETA_SIZE,
      headers: { 'Cache-Control': 'no-store' },
      fonts: [
        { name: 'Display', data: display, weight: 800, style: 'normal' },
        { name: 'Cuerpo', data: cuerpo, weight: 600, style: 'normal' },
      ],
    },
  );
}
