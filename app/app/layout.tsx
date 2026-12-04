import type { Metadata } from 'next';

// La app interna es privada: no debe aparecer en buscadores.
export const metadata: Metadata = {
  title: 'Hoy — CotizaYa',
  description: 'Lo que te deben, lo cotizado este mes y a quién darle seguimiento.',
  robots: { index: false, follow: false },
};

// En escritorio (1280 y 1440 px) el contenido de la app se centra con un ancho máximo, sin estirarse a todo el lienzo.
export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[1120px]">{children}</div>;
}
