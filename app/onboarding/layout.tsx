import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tu primera cotización — CotizaYa',
  description: 'Elige tu oficio y arma tu primera cotización con precios iniciales.',
  robots: { index: false, follow: false },
};

export default function LayoutPrivado({ children }: { children: React.ReactNode }) {
  return children;
}
