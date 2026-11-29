import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { espaciados, forma, radios } from '@/lib/tema';

export interface TarjetaProps {
  children: ReactNode;
  /** Si se pasa, la tarjeta entera es un boton. */
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Tinte de Forma para tarjetas que comunican estado. */
  tinte?: 'blue' | 'mint' | 'peach' | 'lilac' | 'rose';
  estilo?: StyleProp<ViewStyle>;
}

/** Card de Forma: `paper` sobre `canvas`, sin borde ni sombra. */
export function Tarjeta({ children, onPress, accessibilityLabel, tinte, estilo }: TarjetaProps) {
  const fondo = tinte ? { backgroundColor: forma[tinte] } : null;

  if (!onPress) {
    return <View style={[estilos.tarjeta, fondo, estilo]}>{children}</View>;
  }

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        estilos.tarjeta,
        fondo,
        pressed && estilos.presionada,
        estilo,
      ]}
    >
      {children}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: forma.paper,
    borderRadius: radios.tarjeta,
    gap: espaciados.sm,
    padding: espaciados.lg,
  },
  presionada: {
    transform: [{ scale: 0.98 }],
  },
});
