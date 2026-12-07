import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Icono, TRAZO_ICONO, type NombreIcono } from '@/components/ui/Icono';
import { hapticaSeleccion } from '@/lib/haptica';
import { espaciados, forma, fuentes, radios, tamanos, tipografia } from '@/lib/tema';







export interface OpcionSegmento<T extends string> {
  valor: T;
  etiqueta: string;
  icono?: NombreIcono;
}

export interface SegmentadoProps<T extends string> {
  opciones: readonly OpcionSegmento<T>[];
  valor: T;
  onChange: (valor: T) => void;
  accessibilityLabel: string;
  /** `tab` cuando cambia de seccion (pestañas del grupo). */
  rol?: 'tab' | 'radio';
  textoDesactivado?: boolean;
}

/**
 * Segmented de Forma (hasta 4 opciones): carril `fill` con la opcion activa en
 * una capsula `paper`. La seleccion cambia tono y peso, no solo color.
 */
export function Segmentado<T extends string>({
  opciones,
  valor,
  onChange,
  accessibilityLabel,
  rol = 'radio',
  textoDesactivado = false,
}: SegmentadoProps<T>) {
  const {width} = useWindowDimensions();
  const isSmallScreen = width < 600;
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={rol === 'tab' ? 'tablist' : 'radiogroup'}
      style={estilos.carril}
    >
      {opciones.map((opcion) => {
        const activa = opcion.valor === valor;
        return (
          <Pressable
            accessibilityRole={rol}
            accessibilityState={rol === 'tab' ? { selected: activa } : { checked: activa }}
            key={opcion.valor}
            onPress={() => {
              if (!activa) {
                hapticaSeleccion();
              }
              onChange(opcion.valor);
            }}
            style={({ pressed }) => [
              estilos.opcion,
              activa && estilos.opcionActiva,
              pressed && estilos.presionada,
            ]}
          >
            {opcion.icono ? (
              <Icono
                color={activa ? forma.ink : forma.muted}
                nombre={opcion.icono}
                tamano={isSmallScreen ? 13 : 18}
                trazo={activa ? TRAZO_ICONO.activo : TRAZO_ICONO.normal}
              />
            ) : null}
            {(isSmallScreen && textoDesactivado)? null : (
              <Text numberOfLines={1} style={[estilos.texto, activa && estilos.textoActivo]}>
                {opcion.etiqueta}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const INSET = 4;

const estilos = StyleSheet.create({
  carril: {
    backgroundColor: forma.fill,
    borderRadius: radios.pill,
    flexDirection: 'row',
    gap: INSET,
    padding: INSET,
  },
  opcion: {
    alignItems: 'center',
    borderRadius: radios.pill,
    flex: 1,
    flexDirection: 'row',
    gap: espaciados.xs,
    justifyContent: 'center',
    minHeight: tamanos.objetivo,
    paddingHorizontal: espaciados.sm,
  },
  opcionActiva: {
    backgroundColor: forma.paper,
  },
  presionada: {
    transform: [{ scale: 0.98 }],
  },
  texto: {
    color: forma.muted,
    fontFamily: fuentes.medio,
    fontSize: tipografia.cuerpoSm,
  },
  textoActivo: {
    color: forma.ink,
    fontFamily: fuentes.fuerte,
  },
});
