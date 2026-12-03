import { useRouter } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { AvisoConsulta, EstadoConsulta } from '@/components/ui/EstadoConsulta';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { contenidoLista, Pantalla } from '@/components/ui/Pantalla';
import { Texto } from '@/components/ui/Texto';
import { FiltroGrupo } from '@/features/historial/components/FiltroGrupo';
import { RegistroItem } from '@/features/historial/components/RegistroItem';
import { ResumenParticipacion } from '@/features/historial/components/ResumenParticipacion';
import { useMiHistorial } from '@/features/historial/hooks/useMiHistorial';
import { rutas } from '@/lib/rutas';
import { colores, espaciados } from '@/lib/tema';

/** 16 · Mi historial. */
export default function MiHistorialScreen() {
  const router = useRouter();
  const { consulta, grupos, resumen, filtroGrupo, setFiltroGrupo, filas } = useMiHistorial();

  if (!consulta.data) {
    return (
      <Pantalla>
        <EstadoConsulta consulta={consulta}>{() => null}</EstadoConsulta>
      </Pantalla>
    );
  }

  return (
    <Pantalla desplazable={false}>
      <FlatList
        contentContainerStyle={contenidoLista}
        data={filas}
        keyExtractor={(fila) => fila.clave}
        refreshControl={
          <RefreshControl
            onRefresh={() => void consulta.refetch()}
            refreshing={consulta.isRefetching}
            tintColor={colores.acento}
          />
        }
        ListEmptyComponent={
          <EstadoVacio
            descripcion="Cuando participes en una jornada, tu registro aparecerá aquí el mismo día."
            icono="reloj"
            titulo="Todavía no tienes registros"
          />
        }
        ListHeaderComponent={
          <View style={estilos.cabecera}>
            <AvisoConsulta consulta={consulta} />
            <FiltroGrupo grupos={grupos} onChange={setFiltroGrupo} valor={filtroGrupo} />
            {resumen.registros.length > 0 ? <ResumenParticipacion resumen={resumen} /> : null}
          </View>
        }
        renderItem={({ item: fila }) =>
          fila.tipo === 'mes' ? (
            <Texto estilo={estilos.mes} variante="subencabezado">
              {fila.titulo}
            </Texto>
          ) : (
            <RegistroItem
              asistencia={fila.item.asistencia}
              grupoNombre={filtroGrupo ? undefined : fila.item.grupo.nombre}
              jornada={fila.item.jornada}
              onPress={() =>
                router.push(rutas.miRegistro({ grupoId: fila.item.grupo.id, jornadaId: fila.item.jornada.id }))
              }
            />
          )
        }
        showsVerticalScrollIndicator={false}
      />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cabecera: {
    gap: espaciados.md,
  },
  mes: {
    marginTop: espaciados.sm,
  },
});
