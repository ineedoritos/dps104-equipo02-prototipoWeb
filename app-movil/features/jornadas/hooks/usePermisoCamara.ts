import { useCameraPermissions } from 'expo-camera';
import { useState } from 'react';
import { Linking } from 'react-native';

/**
 * Estado del permiso de camara (RNF04, figura 5):
 * - sin_solicitar: se explica para que se usa antes del aviso del sistema (14a, 14c).
 * - concedido: se muestra el visor.
 * - denegado: no se registra la marca; se puede volver a pedir, usar codigo o volver a la jornada (14b, 14d).
 */
export type EstadoPermisoCamara = 'sin_solicitar' | 'concedido' | 'denegado';

/**
 * Permiso real de camara mediante `useCameraPermissions` de `expo-camera`.
 * Conserva la interfaz del flujo: `estado`, `solicitar`, `denegar`, `abrirAjustes`.
 */
export function usePermisoCamara() {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [rechazoPrevio, setRechazoPrevio] = useState(false);

  const estado: EstadoPermisoCamara = permiso?.granted
    ? 'concedido'
    : rechazoPrevio || permiso?.status === 'denied'
      ? 'denegado'
      : 'sin_solicitar';

  const abrirAjustes = () => Linking.openSettings().catch(() => undefined);

  return {
    estado,
    /** Pide el permiso del sistema; si ya no se puede volver a preguntar, abre Ajustes. */
    solicitar: async (): Promise<boolean> => {
      setRechazoPrevio(false);
      if (permiso && !permiso.granted && permiso.canAskAgain === false) {
        await abrirAjustes();
        return false;
      }
      const respuesta = await pedirPermiso();
      return Boolean(respuesta?.granted);
    },
    /** La persona elige "No permitir" en la explicacion previa. */
    denegar: () => setRechazoPrevio(true),
    /** Si el sistema ya no muestra el aviso, el permiso se activa en Ajustes. */
    abrirAjustes,
  };
}
