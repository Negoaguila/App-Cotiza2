import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Escribir cotización — CotizaYa',
  description: 'Escribe el trabajo y sus precios, y revisa la cotización antes de crearla.',
};

export default function LayoutEscribir({ children }: { children: React.ReactNode }) {
  return children;
}
