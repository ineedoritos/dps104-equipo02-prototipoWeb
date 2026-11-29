import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { Estado } from '@/components/ui/Estado';
import { GaleriaFotos } from '@/components/ui/GaleriaFotos';
import { tieneHorasIncompletas } from '@/lib/gruposStore';
import { cifrasTabulares, colores, espaciados, forma, fuentes, interlineado, radios, tamanos, tipografia } from '@/lib/tema';
import type { Asistencia, EstadoAsistencia, FotoJornada, IntegranteConUsuario, Jornada } from '@/types/dominio';

export interface BorradorFila {
  estado: EstadoAsistencia | null;
  motivoAusencia: string;
  teniaHorasRegistradas: boolean;
  resumenHoras: string | null;
}

interface FilaAsistenciaProps {
  borrador?: BorradorFila;
  cambiarMotivo: (usuarioId: string, texto: string) => void;
  evidencias: FotoJornada[];
  integrante: IntegranteConUsuario;
  irAAjustarHoras: (usuarioId: string) => void;
  jornada: Jornada;
  manejarAprobarUno: (asistenciaId: string) => void;
  onRetirarFoto: (id: string) => void;
  registro?: Asistencia;
  seleccionarEstado: (usuarioId: string, estado: EstadoAsistencia) => void;
  usuarioActualId?: string;
}

export function FilaAsistencia({
  borrador: borradorActual,
  cambiarMotivo,
  evidencias,
  integrante,
  irAAjustarHoras,
  jornada,
  manejarAprobarUno,
  onRetirarFoto,
  registro,
  seleccionarEstado,
  usuarioActualId,
}: FilaAsistenciaProps) {
  const borrador = borradorActual ?? {
    estado: null,
    motivoAusencia: '',
    teniaHorasRegistradas: false,
    resumenHoras: null,
  };
  const mostraraLimpiezaHoras =
    borrador.teniaHorasRegistradas &&
    (borrador.estado === 'ausente' || borrador.estado === 'justificada');

  return (
    <View style={styles.tarjetaParticipante}>
      <View style={styles.filaParticipante}>
        <View style={styles.infoParticipante}>
          <Text style={styles.nombreParticipante}>{integrante.usuario.nombre}</Text>
          <Text style={styles.correoParticipante}>{integrante.usuario.correo}</Text>
        </View>

        <View
          accessibilityLabel={`Asistencia de ${integrante.usuario.nombre}`}
          accessibilityRole="radiogroup"
          style={styles.grupoBotonesEstado}
        >
          {(
            [
              { codigo: 'P', nombre: 'Presente', estado: 'presente' as const },
              { codigo: 'A', nombre: 'Ausente', estado: 'ausente' as const },
              { codigo: 'J', nombre: 'Justificada', estado: 'justificada' as const },
            ] as const
          ).map((item) => {
            const activo = borrador.estado === item.estado;
            return (
              <Pressable
                key={item.codigo}
                accessibilityLabel={`${item.nombre} para ${integrante.usuario.nombre}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: activo }}
                hitSlop={4}
                onPress={() => seleccionarEstado(integrante.usuario_id, item.estado)}
                style={[
                  styles.botonLetra,
                  activo && item.estado === 'presente' && styles.botonPresente,
                  activo && item.estado === 'ausente' && styles.botonAusente,
                  activo && item.estado === 'justificada' && styles.botonJustificada,
                ]}
              >
                <Text
                  style={[
                    styles.textoBotonLetra,
                    activo && item.estado === 'presente' && styles.textoPresente,
                    activo && item.estado === 'ausente' && styles.textoAusente,
                    activo && item.estado === 'justificada' && styles.textoJustificada,
                  ]}
                >
                  {item.codigo}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {jornada.modo_fotos !== 'no_permitidas' && evidencias.length > 0 ? (
        <GaleriaFotos fotos={evidencias} esResponsable puedeAgregar={false} onRetirarFoto={onRetirarFoto} />
      ) : null}

      {borrador.estado === 'justificada' ? (
        <CampoTexto
          etiqueta="Motivo de la ausencia"
          onChangeText={(texto) => cambiarMotivo(integrante.usuario_id, texto)}
          placeholder="Ej. Cita médica o examen académico"
          value={borrador.motivoAusencia}
        />
      ) : null}

      {mostraraLimpiezaHoras ? (
        <Text style={styles.advertenciaLimpieza}>
          Al guardar como ausencia, se limpiarán las horas registradas de este
          participante.
        </Text>
      ) : null}

      {borrador.estado === 'presente' && jornada.control_horas ? (
        <View style={styles.filaHoras}>
          <Text style={[styles.textoResumenHoras, cifrasTabulares]}>
            {borrador.resumenHoras ?? 'Sin horas registradas'}
          </Text>
          <Pressable
            accessibilityLabel={`Registrar o ajustar horas de ${integrante.usuario.nombre}`}
            accessibilityRole="button"
            onPress={() => irAAjustarHoras(integrante.usuario_id)}
            style={styles.enlaceHoras}
          >
            <Text style={styles.textoEnlaceHoras}>Registrar / Ajustar horas ›</Text>
          </Pressable>
        </View>
      ) : null}

      {jornada.requiere_validacion && registro ? (
        (() => {
          const reg = registro;
          const esPropio = integrante.usuario_id === usuarioActualId;
          const incompleto = tieneHorasIncompletas(jornada, reg);
          return (
            <View style={styles.filaValidacion}>
              <View style={styles.bloqueEstadoValidacion}>
                <Estado
                  tono={
                    reg.estado_validacion === 'aprobado'
                      ? 'aprobadoValidacion'
                      : 'pendienteValidacion'
                  }
                />
                {incompleto && reg.estado_validacion === 'pendiente' ? (
                  <Text style={styles.textoHorasIncompletas}>
                    Completa la hora de salida antes de aprobar.
                  </Text>
                ) : null}
              </View>

              {reg.estado_validacion === 'pendiente' && !esPropio && !jornada.cancelada ? (
                <Boton
                  accessibilityLabel={`Aprobar registro de ${integrante.usuario.nombre}`}
                  deshabilitado={incompleto}
                  onPress={() => manejarAprobarUno(reg.id)}
                  tamano="sm"
                  titulo="Aprobar"
                  variante="secundario"
                />
              ) : null}
            </View>
          );
        })()
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjetaParticipante: {
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    gap: espaciados.sm,
    padding: espaciados.lg,
  },
  filaParticipante: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.sm,
    justifyContent: 'space-between',
  },
  infoParticipante: {
    flex: 1,
    gap: 2,
  },
  nombreParticipante: {
    color: colores.tinta,
    fontSize: tipografia.cuerpo,
    fontFamily: fuentes.fuerte,
  },
  correoParticipante: {
    color: colores.tintaSuave,
    fontFamily: fuentes.normal,
    fontSize: tipografia.micro,
  },
  grupoBotonesEstado: {
    flexDirection: 'row',
    gap: espaciados.xs,
  },
  botonLetra: {
    alignItems: 'center',
    backgroundColor: colores.papel,
    borderRadius: radios.campo,
    height: tamanos.controlCompacto,
    justifyContent: 'center',
    width: tamanos.controlCompacto,
  },
  botonPresente: {
    backgroundColor: colores.presenteSuave,
    borderColor: colores.acentoBorde,
  },
  botonAusente: {
    backgroundColor: colores.ausenteSuave,
    borderColor: colores.ausente,
  },
  botonJustificada: {
    backgroundColor: colores.justificadaSuave,
    borderColor: colores.justificada,
  },
  textoBotonLetra: {
    color: colores.tintaSuave,
    fontSize: tipografia.cuerpoSm,
    fontFamily: fuentes.fuerte,
  },
  textoPresente: {
    color: colores.presente,
  },
  textoAusente: {
    color: colores.ausente,
  },
  textoJustificada: {
    color: colores.justificada,
  },
  advertenciaLimpieza: {
    color: colores.justificada,
    fontFamily: fuentes.normal,
    fontSize: tipografia.micro,
    lineHeight: interlineado.micro,
  },
  filaHoras: {
    alignItems: 'center',
    borderTopColor: colores.borde,
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciados.sm,
    justifyContent: 'space-between',
    paddingTop: espaciados.sm,
  },
  textoResumenHoras: {
    color: colores.tintaSuave,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
  },
  enlaceHoras: {
    paddingVertical: espaciados.xs,
  },
  textoEnlaceHoras: {
    color: colores.acento,
    fontSize: tipografia.cuerpoSm,
    fontFamily: fuentes.fuerte,
  },
  filaValidacion: {
    alignItems: 'center',
    borderTopColor: forma.line,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: espaciados.sm,
    justifyContent: 'space-between',
    paddingTop: espaciados.sm,
  },
  bloqueEstadoValidacion: {
    flex: 1,
    gap: espaciados.xs,
  },
  textoHorasIncompletas: {
    color: forma.peachInk,
    fontFamily: fuentes.normal,
    fontSize: tipografia.micro,
    lineHeight: 16,
  },
});
