import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Negocio — CotizaYa',
  description: 'Datos de tu negocio, país y moneda, y tu logo para las cotizaciones.',
};

export default function LayoutNegocio({ children }: { children: React.ReactNode }) {
  return children;
}
