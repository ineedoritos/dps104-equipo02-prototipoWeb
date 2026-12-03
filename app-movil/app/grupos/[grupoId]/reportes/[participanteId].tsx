import { StyleSheet, View } from 'react-native';

import { EstadoConsulta } from '@/components/ui/EstadoConsulta';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { Metrica } from '@/components/ui/Metrica';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { useReporteIntegrante } from '@/features/grupos/hooks/useReporteIntegrante';
import { RegistroItem } from '@/features/historial/components/RegistroItem';
import { horas, plural } from '@/lib/formato';
import { espaciados } from '@/lib/tema';

/** 12a · Reporte de integrante (solo lectura). */
export default function ReporteIntegranteScreen() {
  const datos = useReporteIntegrante();
  const { fila, grupo } = datos;

  // Primera carga o error del reporte: aun no se sabe si la persona esta en el.
  if (datos.esResponsable && datos.consulta.datos === undefined) {
    return (
      <Pantalla onVolver={datos.volver} titulo="Reporte de integrante">
        <EstadoConsulta consulta={datos.consulta}>{() => null}</EstadoConsulta>
      </Pantalla>
    );
  }

  if (!datos.esResponsable || !fila || !grupo) {
    return (
      <Pantalla onVolver={datos.volver} titulo="Reporte de integrante">
        <AvisoSinAcceso texto="No encontramos este integrante en el reporte del grupo." />
      </Pantalla>
    );
  }

  const ausencias = fila.ausentesSinMotivo + fila.justificadas;
  const detalle = [
    plural(fila.presentes, 'presente'),
    plural(ausencias, 'ausencia'),
    grupo.control_horas ? `${horas(fila.minutosReconocidos)} reconocidas` : null,
  ];

  return (
    <Pantalla onVolver={datos.volver} titulo={fila.participante.nombre}>
      <Metrica
        detalle={detalle.filter(Boolean).join(' · ')}
        etiqueta="Asistencia en el período"
        valor={fila.tasaAsistencia === null ? '—' : `${fila.tasaAsistencia} %`}
      />

      {datos.registros.length === 0 ? (
        <EstadoVacio
          descripcion="No hay asistencias registradas para esta persona en el período elegido."
          icono="calendario"
          titulo="Sin registros"
        />
      ) : (
        <Seccion titulo="Registros">
          <View style={estilos.lista}>
            {datos.registros.map(({ jornada, asistencia }) => (
              <RegistroItem asistencia={asistencia} jornada={jornada} key={asistencia.id} />
            ))}
          </View>
        </Seccion>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  lista: {
    gap: espaciados.sm,
  },
});
