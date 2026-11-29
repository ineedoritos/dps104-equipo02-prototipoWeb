import { StyleSheet, View } from 'react-native';

import { Metrica } from '@/components/ui/Metrica';
import { Texto } from '@/components/ui/Texto';
import { espaciados } from '@/lib/tema';

export interface ResumenAsistenciaProps {
  presentes: number;
  ausentes: number;
  sinRegistro: number;
  /** Registros por aprobar cuando la jornada exige validacion. */
  pendientes?: number;
}

/** ResumenAsistencia: presentes, ausencias y sin registrar de la jornada. */
export function ResumenAsistencia({ presentes, ausentes, sinRegistro, pendientes = 0 }: ResumenAsistenciaProps) {
  return (
    <View style={estilos.contenedor}>
      <Texto variante="subencabezado">Asistencia del grupo</Texto>
      <View style={estilos.fila}>
        <Metrica etiqueta="Presentes" tamano="sm" valor={String(presentes)} />
        <Metrica etiqueta="Ausentes" tamano="sm" valor={String(ausentes)} />
        <Metrica etiqueta="Sin registrar" tamano="sm" valor={String(sinRegistro)} />
      </View>
      {pendientes > 0 ? (
        <Texto cifras tono="pendiente" variante="leyenda">
          {pendientes === 1 ? '1 registro pendiente de aprobar' : `${pendientes} registros pendientes de aprobar`}
        </Texto>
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
