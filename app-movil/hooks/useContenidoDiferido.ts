import { useEffect, useRef, useState } from 'react';

/** Deja dibujar el indicador de carga antes de montar el contenido pesado. */
export function useContenidoDiferido() {
  const [contenidoListo, setContenidoListo] = useState(false);
  const frame = useRef<number | null>(null);
  const programado = useRef(false);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  const alMostrarEsqueleto = () => {
    if (programado.current) return;
    programado.current = true;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      setContenidoListo(true);
    });
  };

  return { contenidoListo, alMostrarEsqueleto };
}
