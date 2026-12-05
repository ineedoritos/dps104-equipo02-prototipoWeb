import { useEffect, useRef, useState } from 'react';

import type { SeccionGrupo } from '@/features/grupos/secciones';

interface CambioSeccion {
  seccionActual: SeccionGrupo;
  alCambiar: (destino: SeccionGrupo) => void;
}

/** Muestra la seccion elegida mientras el navegador prepara su contenido. */
export function useCambioSeccion({ seccionActual, alCambiar }: CambioSeccion) {
  const [transicion, setTransicion] = useState<{ desde: SeccionGrupo; destino: SeccionGrupo } | null>(null);
  const seccionPendiente = transicion?.desde === seccionActual ? transicion.destino : null;
  const frame = useRef<number | null>(null);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  useEffect(() => {
    if (!transicion || seccionActual !== transicion.destino) return;
    const id = requestAnimationFrame(() => {
      setTransicion((actual) => actual === transicion ? null : actual);
    });
    return () => cancelAnimationFrame(id);
  }, [seccionActual, transicion]);

  const cambiarSeccion = (destino: SeccionGrupo) => {
    if (destino === seccionActual && !seccionPendiente) return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);

    if (destino === seccionActual) {
      setTransicion(null);
      return;
    }

    setTransicion({ desde: seccionActual, destino });
    // Damos tiempo a dibujar el skeleton antes de montar la siguiente seccion.
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        alCambiar(destino);
      });
    });
  };

  return {
    seccionVisible: seccionPendiente ?? seccionActual,
    seccionPendiente,
    cambiarSeccion,
  };
}
