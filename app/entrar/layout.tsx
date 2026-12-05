import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Entrar — Cotivak',
  description: 'Entra a tu cuenta de Cotivak para ver tus cotizaciones y tus clientes.',
};

export default function LayoutEntrar({ children }: { children: React.ReactNode }) {
  return children;
}
