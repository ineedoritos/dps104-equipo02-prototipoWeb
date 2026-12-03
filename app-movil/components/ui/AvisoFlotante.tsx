import { useIsMutating } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Texto } from '@/components/ui/Texto';
import { leerAviso, suscribirAvisos } from '@/lib/avisos';
import { colores, espaciados } from '@/lib/tema';

/** Deja libres la barra de navegacion, las pestañas y el boton principal. */
const SOBRE_EL_PIE = 104;

/**
 * Aviso breve: un error reciente o cambios guardandose. No ocupa espacio ni
 * intercepta toques. La falta de red va en `BarraConexion`.
 */
export function AvisoFlotante() {
  const insets = useSafeAreaInsets();
  const error = useSyncExternalStore(suscribirAvisos, leerAviso);
  const guardando = useIsMutating() > 0;
  const teclado = useKeyboardState((estado) => (estado.isVisible ? estado.height : 0));

  const texto = error ?? (guardando ? 'Guardando…' : null);
  if (!texto) return null;

  return (
    <View
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={[estilos.zona, { bottom: (teclado || insets.bottom) + SOBRE_EL_PIE }]}
    >
      <View style={estilos.pastilla}>
        {!error ? <ActivityIndicator color={colores.superficie} size="small" /> : null}
        <Texto centrado estilo={estilos.texto} variante="leyenda">
          {texto}
        </Texto>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  zona: {
    alignItems: 'center',
    left: espaciados.lg,
    position: 'absolute',
    right: espaciados.lg,
  },
  pastilla: {
    alignItems: 'center',
    backgroundColor: colores.texto,
    borderRadius: 999,
    flexDirection: 'row',
    gap: espaciados.sm,
    paddingHorizontal: espaciados.lg,
    paddingVertical: espaciados.sm,
  },
  texto: {
    color: colores.superficie,
    flexShrink: 1,
  },
});
