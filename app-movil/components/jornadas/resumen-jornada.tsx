import { StyleSheet, Text, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Estado, type TonoEstado } from '@/components/ui/Estado';
import { Icono } from '@/components/ui/Icono';
import { formatearDia, horaEnZona } from '@/lib/fecha';
import { derivarEstadoJornada, type obtenerResumenAsistenciaJornada } from '@/lib/gruposStore';
import { cifrasTabulares, colores, espaciados, forma, fuentes, interletrado, radios, tipografia } from '@/lib/tema';
import type { EstadoJornada, Jornada } from '@/types/dominio';

const MAPA_ESTADO_JORNADA: Record<EstadoJornada, { tono: TonoEstado; etiqueta: string }> = {
  en_curso: { tono: 'enCurso', etiqueta: 'En curso' },
  programada: { tono: 'programada', etiqueta: 'Programada' },
  finalizada: { tono: 'completada', etiqueta: 'Finalizada' },
  cancelada: { tono: 'cancelada', etiqueta: 'Cancelada' },
};

interface ResumenJornadaProps {
  jornada: Jornada;
  pendientesValidacion: number;
  resumen: ReturnType<typeof obtenerResumenAsistenciaJornada>;
}

export function ResumenJornada({ jornada, pendientesValidacion, resumen }: ResumenJornadaProps) {
  const esQR = jornada.modalidad_asistencia === 'qr';
  const metaEstado = MAPA_ESTADO_JORNADA[derivarEstadoJornada(jornada)];
  const fechaTexto = formatearDia(jornada.inicio_en.slice(0, 10), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const horaInicio = horaEnZona(jornada.inicio_en).slice(0, 5);
  const horaFin = horaEnZona(jornada.fin_en).slice(0, 5);
  return (
    <>
      <View style={styles.tarjetaPrincipal}>
        <View style={styles.filaEstado}>
          <Estado etiqueta={metaEstado.etiqueta} tono={metaEstado.tono} />
          <Text style={styles.etiquetaModalidad}>
            {esQR ? 'Modalidad QR' : 'Modalidad manual'} ·{' '}
            {jornada.control_horas ? 'con horas' : 'sin horas'}
          </Text>
        </View>

        <Text style={styles.tituloJornada}>{jornada.titulo}</Text>
        <Text style={styles.descripcionJornada}>{jornada.descripcion}</Text>

        <View style={styles.filaHorario}>
          <Icono color={colores.tintaSuave} nombre="reloj" tamano={16} />
          <Text style={[styles.textoHorario, cifrasTabulares]}>
            {fechaTexto} · {horaInicio} – {horaFin}
          </Text>
        </View>

        {jornada.gps_habilitado ? (
          jornada.ref_ubicacion_en ? (
            <View style={styles.filaHorario}>
              <Icono color={forma.mintInk} nombre="lugar" tamano={16} />
              <Text style={styles.textoUbicacionFijada}>
                Ubicación de referencia fijada (radio 100 m)
              </Text>
            </View>
          ) : (
            <Aviso
              texto="Falta capturar la ubicación de referencia para validar el escaneo QR."
              tipo="info"
            />
          )
        ) : null}

        <View style={styles.filaHorario}>
          <Icono
            color={
              jornada.requiere_validacion && pendientesValidacion > 0
                ? forma.peachInk
                : forma.muted
            }
            nombre={jornada.requiere_validacion ? 'responsable' : 'info'}
            tamano={16}
          />
          <Text
            style={[
              styles.textoValidacion,
              jornada.requiere_validacion && pendientesValidacion > 0
                ? styles.textoValidacionPendiente
                : null,
              cifrasTabulares,
            ]}
          >
            {jornada.requiere_validacion
              ? pendientesValidacion > 0
                ? `${pendientesValidacion} ${pendientesValidacion === 1 ? 'pendiente' : 'pendientes'} de aprobar`
                : 'Validación activa · sin registros pendientes'
              : 'Esta jornada no exige validación'}
          </Text>
        </View>
      </View>

      <View style={styles.gridResumen}>
        <View style={styles.tarjetaStat}>
          <Text style={[styles.valorStat, styles.colorPresente, cifrasTabulares]}>
            {resumen.presentes}
          </Text>
          <Text style={styles.etiquetaStat}>Presentes</Text>
        </View>

        <View style={styles.tarjetaStat}>
          <Text style={[styles.valorStat, styles.colorAusente, cifrasTabulares]}>
            {resumen.ausentesJustificadas}
          </Text>
          <Text style={styles.etiquetaStat}>Aus. / Justif.</Text>
        </View>

        <View style={styles.tarjetaStat}>
          <Text style={[styles.valorStat, cifrasTabulares]}>{resumen.sinRegistrar}</Text>
          <Text style={styles.etiquetaStat}>Sin registrar</Text>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  tarjetaPrincipal: {
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    gap: espaciados.sm,
    padding: espaciados.lg,
  },
  filaEstado: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciados.sm,
    justifyContent: 'space-between',
  },
  etiquetaModalidad: {
    color: colores.tintaSuave,
    fontSize: tipografia.micro,
    fontFamily: fuentes.medio,
  },
  tituloJornada: {
    color: colores.tinta,
    fontSize: tipografia.titulo,
    letterSpacing: interletrado.titulo,
    fontFamily: fuentes.fuerte,
  },
  descripcionJornada: {
    color: colores.tintaSuave,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpo,
    lineHeight: 22,
  },
  filaHorario: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.xs,
    marginTop: espaciados.xs,
  },
  textoHorario: {
    color: colores.tintaSuave,
    flex: 1,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
  },
  textoUbicacionFijada: {
    color: forma.mintInk,
    flex: 1,
    fontFamily: fuentes.medio,
    fontSize: tipografia.cuerpoSm,
  },
  textoValidacion: {
    color: forma.muted,
    flex: 1,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
  },
  textoValidacionPendiente: {
    color: forma.peachInk,
    fontFamily: fuentes.fuerte,
  },
  gridResumen: {
    flexDirection: 'row',
    gap: espaciados.sm,
  },
  tarjetaStat: {
    alignItems: 'center',
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    flex: 1,
    gap: espaciados.xs,
    paddingHorizontal: espaciados.sm,
    paddingVertical: espaciados.md,
  },
  valorStat: {
    color: colores.tinta,
    fontSize: tipografia.titulo,
    letterSpacing: interletrado.titulo,
    fontFamily: fuentes.fuerte,
  },
  colorPresente: {
    color: colores.presente,
  },
  colorAusente: {
    color: colores.ausente,
  },
  etiquetaStat: {
    color: colores.tintaSuave,
    fontSize: tipografia.micro,
    fontFamily: fuentes.medio,
    textAlign: 'center',
  },
});
