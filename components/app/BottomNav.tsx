'use client';

// Navegación inferior compartida por las 4 secciones de la app interna — un
// solo componente en vez de duplicar el nav en cada pantalla. Va pegada al
// borde inferior (sticky) para alcanzarla con el pulgar; `children` permite
// montar encima una barra de acción (p. ej. "Dictar cotización" en Hoy).

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, FileText, Building2 } from 'lucide-react';

const DESTINOS = [
  { href: '/app', label: 'Hoy', icon: Home },
  { href: '/app/clientes', label: 'Clientes', icon: Users },
  { href: '/app/precios', label: 'Precios', icon: FileText },
  { href: '/app/negocio', label: 'Negocio', icon: Building2 },
] as const;

export function BottomNav({ children }: { children?: ReactNode }) {
  const pathname = usePathname();
  const barra = useRef<HTMLDivElement>(null);
  // Publica el alto real de la barra (acción + navegación) en --barra-inferior: el contenido de cada
  // pantalla le suma ese alto y 16 px de aire, así el final de la página nunca queda tapado.
  useEffect(() => {
    const el = barra.current;
    if (!el) return;
    const publicar = () => document.documentElement.style.setProperty('--barra-inferior', `${el.offsetHeight}px`);
    publicar();
    const observador = new ResizeObserver(publicar);
    observador.observe(el);
    return () => {
      observador.disconnect();
      document.documentElement.style.removeProperty('--barra-inferior');
    };
  }, []);
  return (
    <div ref={barra} className="sticky bottom-0 z-20">
      {children}
      <nav
        aria-label="Secciones"
        className="grid grid-cols-4 items-stretch gap-1 border-t border-[color-mix(in_oklab,var(--text-tertiary)_18%,transparent)] bg-[var(--bg)] px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-1"
      >
        {DESTINOS.map(({ href, label, icon: Icon }) => {
          const activo = href === '/app' ? pathname === '/app' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={activo ? 'page' : undefined}
              className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-button)] px-1 text-[12px] font-semibold transition-transform duration-150 active:scale-[0.94] [touch-action:manipulation] ${
                activo ? 'bg-[var(--surface-2)] text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'
              }`}
            >
              <Icon size={20} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
