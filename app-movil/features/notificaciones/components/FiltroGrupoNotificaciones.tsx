import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { espaciados, forma, fuentes, interlineado, radios, tamanos, tipografia } from '@/lib/tema';
import type { Grupo } from '@/types/dominio';

export interface FiltroGrupoNotificacionesProps {
  grupos: Pick<Grupo, 'id' | 'nombre'>[];
  valor: string | null;
  onChange: (grupoId: string | null) => void;
}

/** Chips para filtrar los avisos por grupo: "Todos" y un chip por cada grupo con avisos. */
export function FiltroGrupoNotificaciones({ grupos, valor, onChange }: FiltroGrupoNotificacionesProps) {
  const opciones: { id: string | null; nombre: string }[] = [
    { id: null, nombre: 'Todos' },
    ...grupos.map((grupo) => ({ id: grupo.id, nombre: grupo.nombre })),
  ];

  return (
    <ScrollView contentContainerStyle={estilos.fila} horizontal showsHorizontalScrollIndicator={false}>
      {opciones.map((opcion) => {
        const activo = valor === opcion.id;
        return (
          <Pressable
            accessibilityLabel={`Ver avisos de ${opcion.nombre}`}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
            key={opcion.id ?? 'todos'}
            onPress={() => onChange(opcion.id)}
            style={[estilos.chip, activo ? estilos.chipActivo : estilos.chipInactivo]}
          >
            <Text style={[estilos.texto, { color: activo ? forma.onAction : forma.ink }]}>{opcion.nombre}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  fila: {
    gap: espaciados.sm,
  },
  chip: {
    borderRadius: radios.pill,
    justifyContent: 'center',
    minHeight: tamanos.objetivo,
    paddingHorizontal: espaciados.lg,
  },
  chipActivo: {
    backgroundColor: forma.action,
  },
  chipInactivo: {
    backgroundColor: forma.fill,
  },
  texto: {
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.cuerpoSm,
    lineHeight: interlineado.cuerpoSm,
  },
});
