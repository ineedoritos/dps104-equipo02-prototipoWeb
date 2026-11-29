import { useState } from 'react';
import { Linking } from 'react-native';

/**
 * Estado del permiso de camara (RNF04, figura 5):
 * - sin_solicitar: se explica para que se usa antes del aviso del sistema (14a, 14c).
 * - concedido: se muestra el visor.
 * - denegado: no se registra la marca; se puede volver a pedir o volver a la jornada (14b, 14d).
 */
export type EstadoPermisoCamara = 'sin_solicitar' | 'concedido' | 'denegado';

// Se recuerda durante la sesion de la app, como el permiso real del sistema.
let permisoRecordado: EstadoPermisoCamara = 'sin_solicitar';

/**
 * Permiso de camara. Hoy simula la respuesta del sistema; la siguiente tarea
 * lo cambia por `useCameraPermissions` de `expo-camera` con esta misma interfaz:
 * `solicitar()` pide el permiso y `estado` refleja la respuesta.
 */
export function usePermisoCamara() {
  const [estado, setEstado] = useState<EstadoPermisoCamara>(permisoRecordado);

  const actualizar = (nuevo: EstadoPermisoCamara) => {
    permisoRecordado = nuevo;
    setEstado(nuevo);
  };

  return {
    estado,
    /** Pide el permiso (aviso del sistema). */
    solicitar: async () => actualizar('concedido'),
    /** La persona elige "No permitir" en la explicacion previa. */
    denegar: () => actualizar('denegado'),
    /** Si el sistema ya no muestra el aviso, el permiso se activa en Ajustes. */
    abrirAjustes: () => Linking.openSettings().catch(() => undefined),
  };
}
