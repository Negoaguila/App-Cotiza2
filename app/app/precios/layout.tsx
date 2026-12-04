import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Precios — CotizaYa',
  description: 'Tu lista de precios para armar cotizaciones más rápido.',
};

export default function LayoutPrecios({ children }: { children: React.ReactNode }) {
  return children;
}
