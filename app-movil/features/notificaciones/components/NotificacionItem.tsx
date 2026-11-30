import { StyleSheet, View } from 'react-native';

import { FilaLista } from '@/components/ui/FilaLista';
import type { NombreIcono } from '@/components/ui/Icono';
import { Texto } from '@/components/ui/Texto';
import { formatearFechaRelativa } from '@/lib/fecha';
import { forma, radios } from '@/lib/tema';
import type { Notificacion, TipoEventoNotificacion } from '@/types/dominio';

const EVENTO: Record<TipoEventoNotificacion, { icono: NombreIcono; tinte: 'blue' | 'mint' | 'peach' }> = {
  asistencia_modificada: { icono: 'hecho', tinte: 'blue' },
  horas_actualizadas: { icono: 'reloj', tinte: 'mint' },
  solicitud_revision: { icono: 'alerta', tinte: 'peach' },
};

/** NotificacionItem: aviso con fecha; el punto y el texto "Sin leer" marcan las nuevas. */
export function NotificacionItem({
  item,
  onPress,
  grupoNombre,
}: {
  item: Notificacion;
  onPress: () => void;
  grupoNombre?: string;
}) {
  const evento = EVENTO[item.tipo_evento];
  const cuando = formatearFechaRelativa(item.creado_en);
  return (
    <FilaLista
      accessibilityLabel={`${item.leida ? '' : 'Sin leer. '}${item.titulo}. ${item.mensaje}. ${cuando}`}
      derecha={item.leida ? undefined : <View style={estilos.punto} />}
      icono={evento.icono}
      onPress={onPress}
      subtitulo={`${item.mensaje} · ${cuando}${item.leida ? '' : ' · Sin leer'}`}
      tinte={evento.tinte}
      titulo={item.titulo}
    >
      {grupoNombre ? (
        <Texto tono="suave" variante="sobretitulo">
          {grupoNombre}
        </Texto>
      ) : null}
    </FilaLista>
  );
}

const estilos = StyleSheet.create({
  punto: {
    backgroundColor: forma.blueInk,
    borderRadius: radios.pill,
    height: 8,
    width: 8,
  },
});
