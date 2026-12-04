import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dictar cotización — CotizaYa',
  description: 'Dicta el trabajo y revisa la cotización antes de crearla.',
};

export default function LayoutDictar({ children }: { children: React.ReactNode }) {
  return children;
}
