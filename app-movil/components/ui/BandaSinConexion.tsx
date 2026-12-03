import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Texto } from '@/components/ui/Texto';
import { colores, espaciados } from '@/lib/tema';

const suscribir = (escucha: () => void) => onlineManager.subscribe(escucha);
const leer = () => onlineManager.isOnline();

/** Aviso global de falta de red, visible en cualquier pantalla (RNF04). */
export function BandaSinConexion() {
  const enLinea = useSyncExternalStore(suscribir, leer);
  if (enLinea) return null;

  return (
    <SafeAreaView accessibilityLiveRegion="polite" edges={['bottom']} style={estilos.banda}>
      <Texto centrado variante="leyenda">
        Sin conexión a internet. Los cambios no se pueden guardar.
      </Texto>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  banda: {
    backgroundColor: colores.papel,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: espaciados.sm,
  },
});
