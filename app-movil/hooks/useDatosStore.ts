import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { suscribirFotos } from '@/lib/fotosStore';
import { suscribirStore } from '@/lib/gruposStore';
import { suscribirNotificaciones } from '@/lib/notificacionesStore';
import { suscribirRevisiones } from '@/lib/revisionesStore';

export type FuenteDatos = 'grupos' | 'revisiones' | 'fotos' | 'notificaciones';

const SUSCRIPTORES: Record<FuenteDatos, (escucha: () => void) => () => void> = {
  grupos: suscribirStore,
  revisiones: suscribirRevisiones,
  fotos: suscribirFotos,
  notificaciones: suscribirNotificaciones,
};

/**
 * Lee datos de los stores y los vuelve a leer cuando cambian o cuando la
 * pantalla recupera el foco.
 *
 * Toda lectura de un store pasa por aqui: las funciones de `lib/*Store`
 * devuelven objetos nuevos en cada llamada, por eso no se usa
 * `useSyncExternalStore`. El hook queda fuera del React Compiler para que
 * `leer()` se ejecute en cada render y nunca devuelva un valor viejo.
 */
export function useDatosStore<T>(
  leer: () => T,
  fuentes: readonly FuenteDatos[] = ['grupos'],
): T {
  'use no memo';
  const [, setVersion] = useState(0);
  const clave = fuentes.join('|');

  useFocusEffect(
    useCallback(() => {
      const refrescar = () => setVersion((v) => v + 1);
      refrescar();
      const cancelar = (clave.split('|') as FuenteDatos[]).map((fuente) =>
        SUSCRIPTORES[fuente](refrescar),
      );
      return () => cancelar.forEach((fn) => fn());
    }, [clave]),
  );

  return leer();
}
