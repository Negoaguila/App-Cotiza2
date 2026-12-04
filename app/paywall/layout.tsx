import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Planes — CotizaYa',
  description: 'Gratis para empezar; plan anual o mensual cuando lo necesites.',
  robots: { index: false, follow: false },
};

export default function LayoutPrivado({ children }: { children: React.ReactNode }) {
  return children;
}
