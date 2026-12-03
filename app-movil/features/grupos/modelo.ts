import type { DatosGrupo } from '@/lib/servicios/datosGrupo';
import type { Asistencia, IntegranteConUsuario, Jornada } from '@/types/dominio';

/** Lecturas derivadas de los datos de un grupo. Funciones puras. */

export function integrantesActivos(datos: DatosGrupo | null): IntegranteConUsuario[] {
  return (datos?.integrantes ?? [])
    .filter((i) => i.retirado_en === null)
    .sort((a, b) =>
      a.rol === b.rol
        ? a.usuario.nombre.localeCompare(b.usuario.nombre, 'es')
        : a.rol === 'responsable'
          ? -1
          : 1,
    );
}

export function participantesActivos(datos: DatosGrupo | null): IntegranteConUsuario[] {
  return integrantesActivos(datos).filter((i) => i.rol === 'participante');
}

export function asistenciasDeJornada(datos: DatosGrupo | null, jornadaId: string): Asistencia[] {
  return (datos?.asistencias ?? []).filter((a) => a.jornada_id === jornadaId);
}

export function asistenciaDe(
  datos: DatosGrupo | null,
  jornadaId: string,
  usuarioId: string | undefined,
): Asistencia | undefined {
  return asistenciasDeJornada(datos, jornadaId).find((a) => a.participante_id === usuarioId);
}

export function resumenAsistencia(datos: DatosGrupo | null, jornadaId: string) {
  const registros = new Map(asistenciasDeJornada(datos, jornadaId).map((a) => [a.participante_id, a]));
  const participantes = participantesActivos(datos);
  const estados = participantes.map((p) => registros.get(p.usuario_id)?.estado);
  const presentes = estados.filter((e) => e === 'presente').length;
  const ausentesJustificadas = estados.filter((e) => e === 'ausente' || e === 'justificada').length;
  return {
    presentes,
    ausentesJustificadas,
    sinRegistrar: participantes.length - presentes - ausentesJustificadas,
    totalParticipantes: participantes.length,
  };
}

/** Pendientes que puedo aprobar: ni los mios ni los de horas incompletas (HU12). */
export function registrosAprobables(
  datos: DatosGrupo | null,
  jornada: Jornada | undefined,
  miId: string | undefined,
): Asistencia[] {
  if (!jornada?.requiere_validacion || jornada.cancelada) return [];
  return asistenciasDeJornada(datos, jornada.id).filter(
    (a) =>
      a.estado_validacion === 'pendiente' &&
      a.participante_id !== miId &&
      !(jornada.control_horas && a.estado === 'presente' && (!a.hora_entrada || !a.hora_salida)) &&
      !faltaFoto(datos, jornada, a),
  );
}

export function tieneFoto(datos: DatosGrupo | null, jornadaId: string, usuarioId: string | undefined): boolean {
  return Boolean(datos?.fotos.some((f) => f.jornada_id === jornadaId && f.autor_id === usuarioId));
}

/** Presente en una jornada con fotos obligatorias y sin ninguna foto vigente (HU10 CA03). */
export function faltaFoto(
  datos: DatosGrupo | null,
  jornada: Jornada | undefined,
  asistencia: Asistencia | undefined,
): boolean {
  if (jornada?.modo_fotos !== 'obligatorias' || asistencia?.estado !== 'presente') return false;
  return !tieneFoto(datos, jornada.id, asistencia.participante_id);
}
