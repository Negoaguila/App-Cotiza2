import type { MetadataRoute } from 'next';
import { LEGAL } from '@/lib/legal';
import { OFICIOS_VENTA } from '@/lib/oficiosVenta';

const SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  const fecha = new Date(`${LEGAL.vigencia}T12:00:00`);
  const rutas = ['', ...OFICIOS_VENTA.map((o) => `/${o.slug}`), '/registro', '/terminos', '/privacidad', '/reembolsos', '/cookies', '/aviso-ia'];
  return rutas.map((r) => ({ url: `${SITIO}${r}`, lastModified: fecha, priority: r === '' ? 1 : OFICIOS_VENTA.some((o) => r === `/${o.slug}`) ? 0.8 : 0.5 }));
}
