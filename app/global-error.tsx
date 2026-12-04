'use client';

// Último recurso: si falla el diseño raíz. Debe traer su propio <html>.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="es">
      <body style={{ fontFamily: 'sans-serif', textAlign: 'center', padding: '4rem 1.25rem' }}>
        <h1>Algo no salió bien</h1>
        <p>No pudimos mostrar la página. Inténtalo de nuevo.</p>
        <button type="button" onClick={reset} style={{ height: 48, padding: '0 24px', fontSize: 16 }}>
          Intentar de nuevo
        </button>
      </body>
    </html>
  );
}
