import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { espaciados, forma, fuentes, radios, tamanos, tipografia } from '@/lib/tema';
import type { Grupo } from '@/types/dominio';

export interface FiltroGrupoProps {
  grupos: Array<{ grupo: Grupo; retirado: boolean }>;
  valor: string | undefined;
  onChange: (grupoId: string | undefined) => void;
}

/**
 * FiltroGrupo: capsulas desplazables "Todos" + un grupo cada una. Se usan
 * capsulas y no Segmented porque puede haber mas de cuatro grupos.
 */
export function FiltroGrupo({ grupos, valor, onChange }: FiltroGrupoProps) {
  const opciones = [
    { id: undefined, etiqueta: 'Todos los grupos' },
    ...grupos.map(({ grupo, retirado }) => ({
      id: grupo.id,
      etiqueta: retirado ? `${grupo.nombre} (anterior)` : grupo.nombre,
    })),
  ];

  return (
    <ScrollView
      accessibilityLabel="Filtrar por grupo"
      contentContainerStyle={estilos.fila}
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      {opciones.map((opcion) => {
        const activo = opcion.id === valor;
        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: activo }}
            key={opcion.id ?? 'todos'}
            onPress={() => onChange(opcion.id)}
            style={({ pressed }) => [estilos.capsula, activo && estilos.activa, pressed && estilos.presionada]}
          >
            <Text style={[estilos.texto, activo && estilos.textoActivo]}>{opcion.etiqueta}</Text>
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
  capsula: {
    backgroundColor: forma.fill,
    borderRadius: radios.pill,
    justifyContent: 'center',
    minHeight: tamanos.objetivo,
    paddingHorizontal: espaciados.lg,
  },
  activa: {
    backgroundColor: forma.action,
  },
  presionada: {
    transform: [{ scale: 0.98 }],
  },
  texto: {
    color: forma.ink,
    fontFamily: fuentes.medio,
    fontSize: tipografia.cuerpoSm,
  },
  textoActivo: {
    color: forma.onAction,
    fontFamily: fuentes.fuerte,
  },
});
