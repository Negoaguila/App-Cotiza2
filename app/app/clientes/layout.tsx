import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Clientes — Cotivak',
  description: 'Tus clientes, con cuánto se les ha cotizado y cuánto queda por cobrar.',
};

export default function LayoutClientes({ children }: { children: React.ReactNode }) {
  return children;
}
