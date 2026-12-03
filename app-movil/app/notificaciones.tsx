import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { AvisoConsulta, EstadoConsulta } from '@/components/ui/EstadoConsulta';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { HojaAcciones } from '@/components/ui/HojaAcciones';
import { contenidoLista, Pantalla } from '@/components/ui/Pantalla';
import { Texto } from '@/components/ui/Texto';
import { FiltroGrupoNotificaciones } from '@/features/notificaciones/components/FiltroGrupoNotificaciones';
import { NotificacionItem } from '@/features/notificaciones/components/NotificacionItem';
import { useNotificaciones } from '@/features/notificaciones/hooks/useNotificaciones';
import { espaciados } from '@/lib/tema';

/** 18 · Notificaciones. */
export default function NotificacionesScreen() {
  const n = useNotificaciones();
  const [hojaPermiso, setHojaPermiso] = useState(false);

  return (
    <Pantalla desplazable={false} onVolver={n.volver} titulo="Notificaciones">
      <FlatList
        contentContainerStyle={contenidoLista}
        data={n.notificaciones}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <EstadoConsulta consulta={n.consulta}>
            {() =>
              n.totalNotificaciones > 0 ? (
                <EstadoVacio
                  descripcion="Prueba con otro grupo o toca Todos."
                  icono="notificaciones"
                  titulo="Sin avisos de este grupo"
                />
              ) : (
                <EstadoVacio
                  descripcion="Te avisaremos cuando cambie tu asistencia, se aprueben tus horas o llegue una solicitud de revisión."
                  icono="notificaciones"
                  titulo="Sin notificaciones"
                />
              )
            }
          </EstadoConsulta>
        }
        ListHeaderComponent={
          <View style={estilos.cabecera}>
            {!n.permisoPush ? (
              <Aviso
                accion={
                  <Boton
                    onPress={__DEV__ ? () => setHojaPermiso(true) : n.activarPush}
                    tamano="sm"
                    estilo={estilos.botonTexto}
                    titulo="Activar avisos en el teléfono"
                    variante="fantasma"
                  />
                }
                texto="Los avisos del teléfono están desactivados. Igual verás todo aquí."
                tipo="info"
              />
            ) : null}
            {n.notificaciones.length > 0 ? <AvisoConsulta consulta={n.consulta} /> : null}
            {n.aviso ? <Aviso texto={n.aviso} tipo="info" /> : null}
            {n.gruposConAvisos.length > 1 ? (
              <FiltroGrupoNotificaciones
                grupos={n.gruposConAvisos}
                onChange={n.setFiltroGrupo}
                valor={n.filtroGrupo}
              />
            ) : null}
            {n.notificaciones.length > 0 ? (
              <View style={estilos.encabezadoRecientes}>
                <Texto variante="subencabezado">Recientes</Texto>
                {n.noLeidas > 0 ? (
                  <Boton
                    estilo={estilos.botonTexto}
                    onPress={n.marcarTodasLeidas}
                    tamano="sm"
                    titulo="Marcar todas como leídas"
                    variante="fantasma"
                  />
                ) : null}
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <NotificacionItem grupoNombre={item.grupo?.nombre} item={item} onPress={() => n.abrir(item)} />
        )}
        showsVerticalScrollIndicator={false}
      />

      <HojaAcciones
        acciones={[
          { etiqueta: 'Conceder permiso', icono: 'hecho', onPress: n.activarPush },
          { etiqueta: 'Negar permiso', icono: 'cerrar', peligro: true, onPress: n.negarPush },
        ]}
        onCerrar={() => setHojaPermiso(false)}
        visible={hojaPermiso}
      />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cabecera: {
    gap: espaciados.md,
  },
  // Boton de solo texto: sin relleno lateral para que su texto quede alineado.
  botonTexto: {
    paddingHorizontal: 0,
  },
  encabezadoRecientes: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.sm,
    justifyContent: 'space-between',
  },
});
