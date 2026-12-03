import { onlineManager } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Encabezado } from '@/components/ui/Encabezado';
import { PieAccion } from '@/components/ui/PieAccion';
import { hapticaToque } from '@/lib/haptica';
import { colores, espaciados } from '@/lib/tema';

export interface PantallaProps {
  /** Sin titulo no se dibuja encabezado (pestañas y marco del grupo ya tienen uno). */
  titulo?: string;
  onVolver?: () => void;
  derecha?: ReactNode;
  /** Acciones fijas en la zona del pulgar. */
  pie?: ReactNode;
  /** `false` cuando el contenido trae su propia lista virtualizada. */
  desplazable?: boolean;
  /** Muestra el gesto de deslizar para actualizar. */
  refrescable?: boolean;
  /** Recarga real de datos remotos (`recargar` de `useConsulta`). */
  onRefrescar?: () => Promise<unknown>;
  children: ReactNode;
}

/**
 * Estructura comun de una pantalla de Forma: `canvas` de fondo, encabezado
 * unico, contenido con margen de 16 y pie de accion opcional.
 */
export function Pantalla({
  titulo,
  onVolver,
  derecha,
  pie,
  desplazable = true,
  refrescable = false,
  onRefrescar,
  children,
}: PantallaProps) {
  const [refrescando, setRefrescando] = useState(false);

  const refrescar = () => {
    hapticaToque();
    setRefrescando(true);
    // Sin red la consulta queda en pausa: no dejar el indicador girando.
    if (onRefrescar && onlineManager.isOnline()) {
      void onRefrescar().finally(() => setRefrescando(false));
      return;
    }
    // Datos del mock: ya se actualizan solos; el gesto confirma que la vista esta al dia.
    setTimeout(() => setRefrescando(false), 300);
  };

  return (
    <SafeAreaView edges={titulo ? ['bottom'] : []} style={estilos.pantalla}>
      {titulo ? <Encabezado derecha={derecha} onVolver={onVolver} titulo={titulo} /> : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={estilos.flex}
      >
        {desplazable ? (
          <ScrollView
            contentContainerStyle={estilos.contenido}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              refrescable ? (
                <RefreshControl
                  colors={[colores.acento]}
                  onRefresh={refrescar}
                  refreshing={refrescando}
                  tintColor={colores.acento}
                />
              ) : undefined
            }
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={estilos.flex}>{children}</View>
        )}

        {pie ? <PieAccion>{pie}</PieAccion> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Estilo del contenedor de listas virtualizadas, igual al de `Pantalla`. */
export const contenidoLista = {
  gap: espaciados.md,
  padding: espaciados.lg,
  paddingBottom: espaciados.xxl,
} as const;

const estilos = StyleSheet.create({
  pantalla: {
    backgroundColor: colores.papel,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  contenido: {
    gap: espaciados.lg,
    padding: espaciados.lg,
    paddingBottom: espaciados.xxl,
  },
});
