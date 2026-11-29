import { StyleSheet, View } from 'react-native';

import { Metrica } from '@/components/ui/Metrica';
import { horas, plural } from '@/lib/formato';
import { espaciados } from '@/lib/tema';
import type { ResumenMiHistorial } from '@/types/dominio';

/**
 * ResumenParticipacion / ResumenHoras: tasa de asistencia y, si aplica,
 * horas registradas, reconocidas y pendientes (HU14 CA02 y CA05).
 */
export function ResumenParticipacion({ resumen }: { resumen: ResumenMiHistorial }) {
  return (
    <View style={estilos.contenedor}>
      <Metrica
        detalle={`${plural(resumen.presentes, 'presente')} · ${plural(resumen.justificadas, 'justificada')} · ${plural(resumen.ausentes, 'ausente')}`}
        etiqueta="Asistencia"
        valor={resumen.tasaAsistencia === null ? '—' : `${resumen.tasaAsistencia} %`}
      />
      {resumen.aplicaControlHoras ? (
        <View style={estilos.fila}>
          <Metrica etiqueta="Registradas" tamano="sm" valor={horas(resumen.minutosRegistrados)} />
          <Metrica etiqueta="Reconocidas" tamano="sm" valor={horas(resumen.minutosReconocidos)} />
          <Metrica etiqueta="Pendientes" tamano="sm" valor={horas(resumen.minutosPendientes)} />
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espaciados.sm,
  },
  fila: {
    flexDirection: 'row',
    gap: espaciados.sm,
  },
});
