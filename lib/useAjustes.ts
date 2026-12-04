'use client';

// Lee los ajustes del negocio después del primer render (localStorage no existe
// en el servidor), con los valores por defecto de lib/plantilla.ts mientras tanto.

import { useEffect, useState } from 'react';
import { getAjustes } from './appData';
import { AJUSTES_DEFAULT, type Ajustes } from './plantilla';

export function useAjustes(): Ajustes {
  const [ajustes, setAjustes] = useState<Ajustes>(AJUSTES_DEFAULT);
  useEffect(() => {
    const id = window.setTimeout(() => setAjustes(getAjustes()), 0);
    return () => window.clearTimeout(id);
  }, []);
  return ajustes;
}
