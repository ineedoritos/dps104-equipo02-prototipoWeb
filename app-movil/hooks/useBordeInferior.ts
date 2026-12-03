import { useKeyboardState } from 'react-native-keyboard-controller';
import type { Edge } from 'react-native-safe-area-context';

/**
 * Margen inferior de la barra del sistema. Con el teclado abierto se quita:
 * el teclado ya la tapa y quedaria un hueco sobre el.
 */
export function useBordeInferior(): Edge[] {
  const tecladoVisible = useKeyboardState((estado) => estado.isVisible);
  return tecladoVisible ? [] : ['bottom'];
}
