// expo-router no reexporta este tipo desde la raiz del paquete.
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icono, TRAZO_ICONO } from '@/components/ui/Icono';
import type { NombreIcono } from '@/components/ui/Icono';
import { useBordeInferior } from '@/hooks/useBordeInferior';
import { hapticaSeleccion } from '@/lib/haptica';
import { espaciados, forma, fuentes, interlineado, radios, tamanos, tipografia } from '@/lib/tema';

/** Icono de cada destino, por nombre de ruta. */
const ICONO_RUTA: Record<string, NombreIcono> = {
  index: 'gente',
  historial: 'reloj',
  cuenta: 'cuenta',
};

/** Inset igual en los cuatro lados: radio exterior = interior + inset (34 = 28 + 6). */
const INSET = 6;

/**
 * TabBar de Forma: capsula `paper` flotante con hasta cuatro destinos.
 * El activo va sobre una capsula `canvas` concentrica, en `ink` y trazo 2.1;
 * el resto en `muted`. La etiqueta siempre se ve.
 */
export function BarraTabs({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const bordeInferior = useBordeInferior();
  return (
    <View
      style={[
        styles.zona,
        { paddingBottom: Math.max(bordeInferior.length ? insets.bottom : 0, espaciados.sm) + espaciados.sm },
      ]}
    >
      <View accessibilityRole="tablist" style={styles.barra}>
        {state.routes.map((ruta, indice) => {
          const { options } = descriptors[ruta.key];
          const activo = state.index === indice;
          const etiqueta = typeof options.title === 'string' ? options.title : ruta.name;
          const color = activo ? forma.ink : forma.muted;

          return (
            <Pressable
              accessibilityLabel={etiqueta}
              accessibilityRole="tab"
              accessibilityState={{ selected: activo }}
              key={ruta.key}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: ruta.key })}
              onPress={() => {
                const evento = emitter.emit({
                  type: 'tabPress',
                  target: ruta.key,
                  canPreventDefault: true,
                });
                if (!activo && !evento.defaultPrevented) {
                  hapticaSeleccion();
                  navigateToTab(ruta.key);
                }
              }}
              style={({ pressed }) => [
                styles.destino,
                activo && styles.destinoActivo,
                pressed && styles.presionado,
              ]}
            >
              <View style={styles.iconoContenedor}>
                <Icono
                  color={color}
                  nombre={ICONO_RUTA[ruta.name] ?? 'inicio'}
                  tamano={tamanos.icono}
                  trazo={activo ? TRAZO_ICONO.activo : TRAZO_ICONO.normal}
                />
              </View>
              <Text
                adjustsFontSizeToFit
                minimumFontScale={0.82}
                numberOfLines={1}
                style={[styles.etiqueta, { color }, activo && styles.etiquetaActiva]}
              >
                {etiqueta}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zona: {
    backgroundColor: forma.canvas,
    paddingTop: espaciados.sm,
  },
  barra: {
    backgroundColor: forma.paper,
    borderRadius: radios.pill,
    flexDirection: 'row',
    gap: INSET,
    marginHorizontal: espaciados.lg,
    padding: INSET,
  },
  destino: {
    alignItems: 'center',
    borderRadius: radios.pill,
    flex: 1,
    gap: 2,
    height: tamanos.barraPestanas,
    justifyContent: 'center',
    minWidth: 64,
    paddingHorizontal: espaciados.xs,
  },
  iconoContenedor: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  insignia: {
    alignItems: 'center',
    backgroundColor: forma.roseInk,
    borderRadius: radios.pill,
    height: 16,
    justifyContent: 'center',
    minWidth: 16,
    paddingHorizontal: espaciados.xs,
    position: 'absolute',
    right: -10,
    top: -4,
  },
  textoInsignia: {
    color: forma.onAction,
    fontFamily: fuentes.fuerte,
    fontSize: 10,
    lineHeight: 12,
  },
  destinoActivo: {
    backgroundColor: forma.canvas,
  },
  presionado: {
    transform: [{ scale: 0.98 }],
  },
  etiqueta: {
    fontFamily: fuentes.medio,
    fontSize: tipografia.micro,
    lineHeight: interlineado.micro,
  },
  etiquetaActiva: {
    fontFamily: fuentes.fuerte,
  },
});
