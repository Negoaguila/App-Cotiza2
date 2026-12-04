'use client';

// El dato héroe cuenta desde 0 al cargar y, cuando el
// valor cambia después (cobraste algo, llegó otra cotización), cuenta desde el valor
// anterior hasta el nuevo. Con movimiento reducido aparece directo.

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export function useCountUp(objetivo: number, ms = 700): number {
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  const actual = useRef(0);
  useEffect(() => {
    if (reduce) {
      actual.current = objetivo;
      setN(objetivo);
      return;
    }
    let raf = 0;
    const desde = actual.current;
    const inicio = performance.now();
    const paso = (t: number) => {
      const p = Math.min(1, (t - inicio) / ms);
      actual.current = desde + (objetivo - desde) * (1 - (1 - p) ** 3);
      setN(actual.current);
      if (p < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [objetivo, ms, reduce]);
  return n;
}
