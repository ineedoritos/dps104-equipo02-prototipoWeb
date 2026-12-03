import { useKeyboardState } from 'react-native-keyboard-controller';
import type { Edge } from 'react-native-safe-area-context';

import { useEnLinea } from '@/hooks/useEnLinea';

/**
 * Margen inferior de la barra del sistema. No se aplica cuando algo ya ocupa esa
 * zona (el teclado o la barra "Sin conexion"): quedaria un hueco doble.
 */
export function useBordeInferior(): Edge[] {
  const tecladoVisible = useKeyboardState((estado) => estado.isVisible);
  const enLinea = useEnLinea();
  return tecladoVisible || !enLinea ? [] : ['bottom'];
}
