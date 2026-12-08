import { StyleSheet, View } from 'react-native';

import { ESTADO_JORNADA, Estado } from '@/components/ui/Estado';
import { Icono, type NombreIcono } from '@/components/ui/Icono';
import { Texto } from '@/components/ui/Texto';
import { fechaLarga, rangoHorario } from '@/lib/formato';
import { espaciados, forma } from '@/lib/tema';
import type { EstadoJornada, Grupo, Jornada } from '@/types/dominio';

export interface CabeceraJornadaProps {
  grupo: Grupo;
  jornada: Jornada;
  estado: EstadoJornada;
}

function Dato({ icono, texto }: { icono: NombreIcono; texto: string }) {
  return (
    <View style={estilos.dato}>
      <Icono color={forma.muted} nombre={icono} tamano={16} />
      <Texto cifras estilo={estilos.flex} tono="suave" variante="cuerpoSm">
        {texto}
      </Texto>
    </View>
  );
}

/** Contexto de la jornada: grupo, estado, modalidad, fecha y horario. */
export function CabeceraJornada({ grupo, jornada, estado }: CabeceraJornadaProps) {
  const meta = ESTADO_JORNADA[estado];
  const modalidad = jornada.modalidad_asistencia === 'qr' ? 'Asistencia por QR' : 'Asistencia manual';
  return (
    <View style={estilos.contenedor}>
      <View style={estilos.fila}>
        <Estado etiqueta={meta.etiqueta} tono={meta.tono} />
        <Texto estilo={estilos.flex} numberOfLines={1} tono="suave" variante="leyenda">
          {grupo.nombre}
        </Texto>
      </View>
      {jornada.descripcion ? <Texto variante="cuerpoSm">{jornada.descripcion}</Texto> : null}
      <Dato icono="calendario" texto={`${fechaLarga(jornada.inicio_en)} · ${rangoHorario(jornada)}`} />
      <Dato
        icono={jornada.modalidad_asistencia === 'qr' ? 'qr' : 'lista'}
        texto={jornada.control_horas ? `${modalidad} con control de horas` : modalidad}
      />
      {jornada.gps_habilitado ? (
        <Dato
          icono="lugar"
          texto={
            jornada.ref_ubicacion_en
              ? jornada.ref_direccion
                ? `${jornada.ref_direccion} · Cercanía ${jornada.radio_metros ?? 100} m`
                : `Se comprueba la cercanía (${jornada.radio_metros ?? 100} m)`
              : 'Falta fijar la ubicación de referencia'
          }
        />
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espaciados.sm,
  },
  fila: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.sm,
  },
  dato: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.sm,
  },
  flex: {
    flex: 1,
  },
});
