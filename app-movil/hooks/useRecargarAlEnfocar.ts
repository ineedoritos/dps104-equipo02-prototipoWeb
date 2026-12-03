import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

/** Vuelve a consultar cuando la pantalla recupera el foco (no en la primera vez). */
export function useRecargarAlEnfocar(recargar: () => unknown): void {
  const primera = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (primera.current) {
        primera.current = false;
        return;
      }
      void recargar();
    }, [recargar]),
  );
}
