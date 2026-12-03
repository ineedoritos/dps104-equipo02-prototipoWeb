import type { DatosGrupo } from '@/lib/servicios/datosGrupo';
import type { Asistencia, IntegranteConUsuario } from '@/types/dominio';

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
