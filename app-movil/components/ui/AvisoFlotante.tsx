import { onlineManager, useIsMutating, useQueryClient } from '@tanstack/react-query';
import { useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Texto } from '@/components/ui/Texto';
import { leerAviso, suscribirAvisos } from '@/lib/avisos';
import { comprobarRed } from '@/lib/red';
import { colores, espaciados } from '@/lib/tema';

/** Deja libres la barra de navegacion, las pestañas y el boton principal. */
const SOBRE_EL_PIE = 104;

const suscribirRed = (escucha: () => void) => onlineManager.subscribe(escucha);
const leerRed = () => onlineManager.isOnline();

/**
 * Aviso flotante unico: error reciente, falta de red o cambios guardandose.
 * No ocupa espacio en la pantalla; solo "Reintentar" recibe toques. La red tambien
 * se vuelve a comprobar sola (`lib/red.ts`): el boton es para no esperar.
 */
export function AvisoFlotante() {
  const insets = useSafeAreaInsets();
  const enLinea = useSyncExternalStore(suscribirRed, leerRed);
  const error = useSyncExternalStore(suscribirAvisos, leerAviso);
  const guardando = useIsMutating() > 0;
  const teclado = useKeyboardState((estado) => (estado.isVisible ? estado.height : 0));

  const cliente = useQueryClient();
  const [reintentando, setReintentando] = useState(false);

  const reintentar = async () => {
    setReintentando(true);
    try {
      if (await comprobarRed()) await cliente.refetchQueries({ type: 'active' });
    } finally {
      setReintentando(false);
    }
  };

  const texto = error ?? (!enLinea ? 'Sin conexión' : guardando ? 'Guardando…' : null);
  if (!texto) return null;

  return (
    <View
      accessibilityLiveRegion="polite"
      pointerEvents="box-none"
      style={[estilos.zona, { bottom: (teclado || insets.bottom) + SOBRE_EL_PIE }]}
    >
      <View style={estilos.pastilla}>
        {reintentando || (!error && enLinea) ? <ActivityIndicator color={colores.superficie} size="small" /> : null}
        <Texto centrado estilo={estilos.texto} variante="leyenda">
          {texto}
        </Texto>
        {!enLinea && !error ? (
          <Pressable
            accessibilityRole="button"
            disabled={reintentando}
            hitSlop={16}
            onPress={() => void reintentar()}
          >
            <Texto estilo={estilos.accion} variante="leyenda">
              Reintentar
            </Texto>
          </Pressable>
        ) : null}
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
  accion: {
    color: colores.superficie,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
