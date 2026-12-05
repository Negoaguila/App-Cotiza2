import type { Metadata } from 'next';
import { PaginaVenta } from '@/components/landing/PaginaVenta';
import { metadatosDeOficio } from '@/lib/oficiosVenta';

export const metadata: Metadata = metadatosDeOficio('pintores');

export default function Pagina() {
  return <PaginaVenta oficioSlug="pintores" />;
}
