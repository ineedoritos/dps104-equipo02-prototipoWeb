import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { HojaAcciones } from '@/components/ui/HojaAcciones';
import { contenidoLista, Pantalla } from '@/components/ui/Pantalla';
import { Texto } from '@/components/ui/Texto';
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
          <EstadoVacio
            descripcion="Te avisaremos cuando cambie tu asistencia, se aprueben tus horas o llegue una solicitud de revisión."
            icono="notificaciones"
            titulo="Sin notificaciones"
          />
        }
        ListFooterComponent={
          n.noLeidas > 0 ? (
            <Boton onPress={n.marcarTodasLeidas} titulo="Marcar todas como leídas" variante="secundario" />
          ) : undefined
        }
        ListHeaderComponent={
          <View style={estilos.cabecera}>
            {!n.permisoPush ? (
              <Aviso
                accion={
                  <Boton
                    onPress={__DEV__ ? () => setHojaPermiso(true) : n.activarPush}
                    tamano="sm"
                    titulo="Activar avisos en el teléfono"
                    variante="secundario"
                  />
                }
                texto="Los avisos del teléfono están desactivados. Igual verás todo aquí."
                tipo="info"
              />
            ) : null}
            {n.aviso ? <Aviso texto={n.aviso} tipo="info" /> : null}
            {n.notificaciones.length > 0 ? <Texto variante="subencabezado">Recientes</Texto> : null}
          </View>
        }
        renderItem={({ item }) => <NotificacionItem item={item} onPress={() => n.abrir(item)} />}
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
});
