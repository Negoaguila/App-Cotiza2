// Piezas de los documentos legales: una sola maqueta para que privacidad, términos,
// reembolsos, cookies y aviso de IA se lean igual (índice, secciones numeradas, vigencia,
// enlaces cruzados) y funcionen en pantalla y al imprimir.

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronLeft, TriangleAlert } from 'lucide-react';
import { LEGAL, correoPublico, fechaLarga, pendientesLegal } from '@/lib/legal';

const DOCS = [
  { href: '/terminos', label: 'Términos y Condiciones' },
  { href: '/privacidad', label: 'Política de Privacidad' },
  { href: '/reembolsos', label: 'Garantía y reembolsos' },
  { href: '/cookies', label: 'Cookies y almacenamiento' },
  { href: '/aviso-ia', label: 'Aviso de IA y dictado' },
] as const;

export interface SeccionDef {
  id: string;
  titulo: string;
}

export function PaginaLegal({
  titulo,
  resumen,
  secciones,
  actual,
  children,
}: {
  titulo: string;
  /** Una o dos frases en lenguaje llano: de qué trata el documento. */
  resumen: string;
  secciones: SeccionDef[];
  actual: (typeof DOCS)[number]['href'];
  children: ReactNode;
}) {
  const pendientes = pendientesLegal();
  return (
    <main className="min-h-dvh bg-[var(--bg)] px-5 py-8 text-[var(--text-primary)] [font-family:var(--font-body)] print:py-0">
      <div className="mx-auto max-w-[720px]">
        <Link href="/" className="flex min-h-11 w-fit items-center gap-1 text-[16px] font-medium text-[var(--accent-text)] print:hidden">
          <ChevronLeft size={16} aria-hidden="true" /> Volver a {LEGAL.producto}
        </Link>

        {pendientes.length > 0 && (
          <div role="note" className="mt-4 flex gap-3 border-l-[3px] border-[var(--color-error)] bg-[color-mix(in_oklab,var(--color-error)_8%,var(--surface))] p-4 text-[16px] leading-snug print:hidden">
            <TriangleAlert size={18} className="mt-0.5 shrink-0 text-[var(--color-error)]" aria-hidden="true" />
            <p>
              <b>Plantilla sin completar.</b> Antes de publicar, completa tus datos en <code>lib/legal.ts</code> (faltan: {pendientes.join(', ')}). Este aviso desaparece solo cuando termines.
            </p>
          </div>
        )}

        <p className="mt-6 text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--accent-text)]">Documento legal</p>
        <h1 className="mt-1 text-balance text-[36px] font-bold leading-[1.1] [font-family:var(--font-display)]">{titulo}</h1>
        <p className="mt-2 text-[16px] text-[var(--text-secondary)]">
          Versión {LEGAL.version} · Vigente desde el {fechaLarga(LEGAL.vigencia)}
        </p>
        <p className="tarjeta borde-acento mt-5 rounded-[var(--radius-card)] px-5 py-4 text-[16px] leading-snug">{resumen}</p>

        <nav aria-label="Contenido" className="mt-6 print:hidden">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">En este documento</p>
          <ol className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {secciones.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex min-h-11 items-center gap-2 text-[16px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                  <span className="tabular-nums text-[var(--accent-text)]">{i + 1}.</span> {s.titulo}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-8 flex flex-col gap-9">{children}</div>

        <aside className="mt-12 border-t border-[color-mix(in_oklab,var(--text-primary)_18%,transparent)] pt-6 print:hidden">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">Otros documentos</p>
          <ul className="mt-2 flex flex-col">
            {DOCS.filter((d) => d.href !== actual).map((d) => (
              <li key={d.href}>
                <Link href={d.href} className="flex min-h-11 items-center text-[16px] font-medium text-[var(--accent-text)]">
                  {d.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[16px] leading-snug text-[var(--text-secondary)]">
            ¿Dudas sobre este documento? Escribe a <Correo valor={LEGAL.operador.correoSoporte} />.
          </p>
        </aside>
      </div>
    </main>
  );
}

export function Seccion({ id, n, titulo, children }: { id: string; n: number; titulo: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-6">
      <h2 id={`${id}-t`} className="text-[22px] font-bold leading-tight [font-family:var(--font-display)]">
        <span className="mr-2 tabular-nums text-[var(--accent-text)]">{n}.</span>
        {titulo}
      </h2>
      <div className="mt-3 flex flex-col gap-3 text-[16px] leading-relaxed text-[var(--text-secondary)]">{children}</div>
    </section>
  );
}

/** Correo que se enlaza solo si es real. Sin enlace, se muestra el texto tal cual: en rojo solo un marcador [COMPLETAR],
 * y el correo de ejemplo como texto normal (sin mailto roto). */
export function Correo({ valor }: { valor: string }) {
  const publico = correoPublico(valor);
  if (publico) return <a className="underline" href={`mailto:${publico}`}>{publico}</a>;
  return valor.trim().startsWith('[') ? (
    <span className="font-semibold text-[var(--color-error)]">{valor}</span>
  ) : (
    <span>{valor}</span>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p>{children}</p>;
}

export function B({ children }: { children: ReactNode }) {
  return <b className="font-semibold text-[var(--text-primary)]">{children}</b>;
}

export function Lista({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-[var(--accent)]">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

/* En pantallas angostas (menos de 640 px) cada fila se apila como bloque con el nombre de la columna
   delante (data-label): así la tabla cabe sin desplazarse a los lados. En escritorio queda como tabla. */
export function Tabla({ cabeza, filas }: { cabeza: string[]; filas: ReactNode[][] }) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-[color-mix(in_oklab,var(--text-primary)_16%,transparent)] sm:overflow-x-auto">
      <table className="w-full border-collapse text-left text-[16px] max-sm:block sm:min-w-[480px]">
        <thead className="bg-[var(--surface-2)] text-[12px] uppercase tracking-[0.05em] text-[var(--text-secondary)] max-sm:sr-only">
          <tr>
            {cabeza.map((c) => (
              <th key={c} scope="col" className="px-3 py-2.5 font-bold">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody className="max-sm:block">
          {filas.map((f, i) => (
            <tr key={i} className="border-t border-[color-mix(in_oklab,var(--text-primary)_12%,transparent)] align-top max-sm:block max-sm:px-3 max-sm:py-2">
              {f.map((c, j) => (
                <td
                  key={j}
                  data-label={cabeza[j]}
                  className={`px-3 py-2.5 max-sm:block max-sm:px-0 max-sm:py-1 max-sm:[overflow-wrap:anywhere] max-sm:before:mb-0.5 max-sm:before:block max-sm:before:text-[12px] max-sm:before:font-bold max-sm:before:uppercase max-sm:before:tracking-[0.05em] max-sm:before:text-[var(--text-secondary)] max-sm:before:content-[attr(data-label)] ${j === 0 ? 'font-semibold text-[var(--text-primary)]' : ''}`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Nota({ children }: { children: ReactNode }) {
  return <p className="rounded-[var(--radius-button)] bg-[var(--surface-2)] px-4 py-3 text-[16px] leading-snug">{children}</p>;
}
