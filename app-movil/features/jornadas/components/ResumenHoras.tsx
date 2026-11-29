import { StyleSheet, View } from 'react-native';

import { Texto } from '@/components/ui/Texto';
import { horaCorta, horas } from '@/lib/formato';
import { espaciados, forma, radios } from '@/lib/tema';
import type { Asistencia } from '@/types/dominio';

function Fila({ etiqueta, valor, ultima = false }: { etiqueta: string; valor: string; ultima?: boolean }) {
  return (
    <View style={[estilos.fila, !ultima && estilos.divisor]}>
      <Texto tono="suave" variante="cuerpoSm">
        {etiqueta}
      </Texto>
      <Texto cifras variante="etiqueta">
        {valor}
      </Texto>
    </View>
  );
}

/** ResumenHoras de un registro: entrada, salida, duracion y tiempo reconocido (HU14 CA02). */
export function ResumenHoras({ asistencia }: { asistencia: Asistencia }) {
  const pendiente = asistencia.estado_validacion === 'pendiente';
  return (
    <View style={estilos.tarjeta}>
      <Fila etiqueta="Entrada" valor={horaCorta(asistencia.hora_entrada)} />
      <Fila etiqueta="Salida" valor={horaCorta(asistencia.hora_salida)} />
      <Fila etiqueta="Duración registrada" valor={asistencia.duracion_minutos == null ? '—' : horas(asistencia.duracion_minutos)} />
      <Fila
        etiqueta={pendiente ? 'Reconocido (por aprobar)' : 'Tiempo reconocido'}
        ultima
        valor={horas(asistencia.minutos_reconocidos ?? asistencia.duracion_minutos)}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: forma.paper,
    borderRadius: radios.tarjeta,
    paddingHorizontal: espaciados.lg,
  },
  fila: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 52,
  },
  divisor: {
    borderBottomColor: forma.line,
    borderBottomWidth: 1,
  },
});
