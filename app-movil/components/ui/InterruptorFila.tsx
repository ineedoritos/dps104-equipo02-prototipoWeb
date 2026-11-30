import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Texto } from '@/components/ui/Texto';
import { hapticaSeleccion } from '@/lib/haptica';
import { espaciados, forma, tamanos } from '@/lib/tema';

export interface InterruptorFilaProps {
  titulo: string;
  descripcion?: string;
  valor: boolean;
  onChange: (valor: boolean) => void;
  deshabilitado?: boolean;
}

/** Fila con Switch de Forma: toda la fila alterna el valor. */
export function InterruptorFila({
  titulo,
  descripcion,
  valor,
  onChange,
  deshabilitado = false,
}: InterruptorFilaProps) {
  const cambiar = (nuevoValor: boolean) => {
    hapticaSeleccion();
    onChange(nuevoValor);
  };

  return (
    <Pressable
      accessibilityHint={descripcion}
      accessibilityLabel={titulo}
      accessibilityRole="switch"
      accessibilityState={{ checked: valor, disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={() => cambiar(!valor)}
      style={[estilos.fila, deshabilitado && estilos.deshabilitada]}
    >
      <View style={estilos.textos}>
        <Texto variante="etiqueta">{titulo}</Texto>
        {descripcion ? (
          <Texto tono="suave" variante="leyenda">
            {descripcion}
          </Texto>
        ) : null}
      </View>
      <Switch
        accessible={false}
        disabled={deshabilitado}
        onValueChange={cambiar}
        thumbColor={forma.paper}
        trackColor={{ false: forma.lineStrong, true: forma.action }}
        value={valor}
      />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  fila: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.md,
    minHeight: tamanos.fila,
  },
  deshabilitada: {
    opacity: 0.42,
  },
  textos: {
    flex: 1,
    gap: 2,
  },
});
