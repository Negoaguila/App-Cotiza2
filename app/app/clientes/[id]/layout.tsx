import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Historial del cliente — Cotivak',
  description: 'Todas las cotizaciones de este cliente, con acceso directo a compartirlas.',
};

export default function LayoutCliente({ children }: { children: React.ReactNode }) {
  return children;
}
