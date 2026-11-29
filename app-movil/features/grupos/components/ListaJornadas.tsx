import { StyleSheet, View } from 'react-native';

import { Seccion } from '@/components/ui/Seccion';
import type { ItemJornada } from '@/features/grupos/hooks/useJornadasGrupo';
import { JornadaCard } from '@/features/jornadas/components/JornadaCard';
import { espaciados } from '@/lib/tema';

export interface ListaJornadasProps {
  titulo?: string;
  items: ItemJornada[];
  onAbrir: (jornadaId: string) => void;
}

/** Lista de JornadaCard; si no hay elementos no dibuja nada. */
export function ListaJornadas({ titulo, items, onAbrir }: ListaJornadasProps) {
  if (items.length === 0) return null;

  const lista = (
    <View style={estilos.lista}>
      {items.map(({ jornada, estado, miRegistro }) => (
        <JornadaCard
          contexto={miRegistro}
          estado={estado}
          jornada={jornada}
          key={jornada.id}
          onPress={() => onAbrir(jornada.id)}
        />
      ))}
    </View>
  );

  return titulo ? <Seccion titulo={titulo}>{lista}</Seccion> : lista;
}

const estilos = StyleSheet.create({
  lista: {
    gap: espaciados.sm,
  },
});
