import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Texto } from '@/components/ui/Texto';
import { useEnLinea } from '@/hooks/useEnLinea';
import { comprobarRed } from '@/lib/red';
import { colores, espaciados } from '@/lib/tema';

/**
 * Barra rectangular al pie mientras no hay conexion (RNF04). Ocupa su propio
 * espacio, asi que no tapa nada. La red se comprueba sola (`lib/red.ts`);
 * "Reintentar" es para no esperar.
 */
export function BarraConexion() {
  const enLinea = useEnLinea();
  const insets = useSafeAreaInsets();
  const tecladoVisible = useKeyboardState((estado) => estado.isVisible);
  const cliente = useQueryClient();
  const [reintentando, setReintentando] = useState(false);

  if (enLinea) return null;

  const reintentar = async () => {
    setReintentando(true);
    try {
      if (await comprobarRed()) await cliente.refetchQueries({ type: 'active' });
    } finally {
      setReintentando(false);
    }
  };

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[estilos.barra, { paddingBottom: (tecladoVisible ? 0 : insets.bottom) + espaciados.sm }]}
    >
      <Texto estilo={estilos.texto} variante="leyenda">
        Sin conexión
      </Texto>
      <Pressable accessibilityRole="button" disabled={reintentando} hitSlop={16} onPress={() => void reintentar()}>
        <Texto estilo={estilos.accion} variante="leyenda">
          {reintentando ? 'Reintentando…' : 'Reintentar'}
        </Texto>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    alignItems: 'center',
    backgroundColor: colores.texto,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: espaciados.lg,
    paddingTop: espaciados.sm,
  },
  texto: {
    color: colores.superficie,
  },
  accion: {
    color: colores.superficie,
    fontWeight: '700',
  },
});
