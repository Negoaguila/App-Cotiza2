import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cotización — CotizaYa',
  description: 'Revisa, comparte o descarga esta cotización y lleva su seguimiento.',
};

export default function LayoutCotizacion({ children }: { children: React.ReactNode }) {
  return children;
}
