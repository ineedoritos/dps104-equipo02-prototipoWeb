import dayjs from 'dayjs';

import { derivarEstadoJornada } from '@/lib/estadoJornada';
import { aISOConOffset, fechaEnZona, fechaHoraEnZona, horaEnZona } from '@/lib/fecha';
import { estadoGrupos, guardarEstadoGrupos, store } from '@/lib/store';
import { crearNotificacion } from '@/lib/notificacionesStore';
import { distanciaMetros, type LecturaUbicacion } from '@/lib/ubicacion';
import {
  ErrorDominio,
  type Asistencia,
  type CodigoQR,
  type EstadoAsistencia,
  type EstadoJornada,
  type FilaReporteGrupo,
  type Grupo,
  type IntegranteConUsuario,
  type IntegranteGrupo,
  type Jornada,
  type ModalidadAsistencia,
  type ModoFotos,
  type OrigenUbicacion,
  type RegistroHistorial,
  type ResultadoRegistroQR,
  type ResumenGrupoUsuario,
  type ResumenMiHistorial,
  type ResumenReporteGrupo,
  type RolGrupo,
  type UsuarioCuenta,
} from '@/types/dominio';

export const suscribirStore = store.subscribe;

export function obtenerSesionActual(): UsuarioCuenta | null {
  const { sesionActual } = estadoGrupos();
  return sesionActual;
}

/** Se movio a `lib/estadoJornada.ts`; se reexporta mientras el mock lo use. */
export { derivarEstadoJornada };


export function obtenerGrupoPorId(grupoId: string): Grupo | undefined {
  const { grupos } = estadoGrupos();
  return grupos.find((g) => g.id === grupoId);
}

export function obtenerMiRolEnGrupo(grupoId: string): RolGrupo | null {
  const { integrantes, sesionActual } = estadoGrupos();
  if (!sesionActual) {
    return null;
  }
  const membresia = integrantes.find(
    (i) => i.grupo_id === grupoId && i.usuario_id === sesionActual?.id && i.retirado_en === null,
  );
  return membresia?.rol ?? null;
}

function exigirResponsable(grupoId: string): UsuarioCuenta {
  const { sesionActual } = estadoGrupos();
  if (!sesionActual || obtenerMiRolEnGrupo(grupoId) !== 'responsable') {
    throw new ErrorDominio(
      'ERR_NO_AUTORIZADO',
      'Solo un responsable activo puede realizar esta acción.',
    );
  }
  return sesionActual;
}

export function obtenerIntegrantesActivos(grupoId: string): IntegranteConUsuario[] {
  const { usuarios, integrantes } = estadoGrupos();
  return integrantes
    .filter((i) => i.grupo_id === grupoId && i.retirado_en === null)
    .map((i) => {
      const usuario = usuarios.find((u) => u.id === i.usuario_id);
      if (!usuario) {
        return null;
      }
      return { ...i, usuario };
    })
    .filter((item): item is IntegranteConUsuario => item !== null)
    .sort((a, b) => {
      if (a.rol !== b.rol) {
        return a.rol === 'responsable' ? -1 : 1;
      }
      return a.usuario.nombre.localeCompare(b.usuario.nombre);
    });
}

function contarResponsablesActivos(grupoId: string): number {
  const { integrantes } = estadoGrupos();
  return integrantes.filter(
    (i) => i.grupo_id === grupoId && i.retirado_en === null && i.rol === 'responsable',
  ).length;
}

export function obtenerJornadasDeGrupo(grupoId: string): Jornada[] {
  const { jornadas } = estadoGrupos();
  return jornadas
    .filter((j) => j.grupo_id === grupoId)
    .sort((a, b) => a.inicio_en.localeCompare(b.inicio_en));
}

export function agruparJornadas(lista: Jornada[]): {
  hoy: Jornada[];
  proximas: Jornada[];
  anteriores: Jornada[];
} {
  const hoyFecha = fechaEnZona();
  const hoy: Jornada[] = [];
  const proximas: Jornada[] = [];
  const anteriores: Jornada[] = [];

  for (const jornada of lista) {
    const fechaJornada = fechaEnZona(jornada.inicio_en);
    if (jornada.cancelada || fechaJornada < hoyFecha) {
      anteriores.push(jornada);
    } else if (fechaJornada === hoyFecha) {
      hoy.push(jornada);
    } else {
      proximas.push(jornada);
    }
  }

  return { hoy, proximas, anteriores };
}

export function obtenerJornadaPorId(jornadaId: string): Jornada | undefined {
  const { jornadas } = estadoGrupos();
  return jornadas.find((j) => j.id === jornadaId);
}

export function jornadaTieneRegistros(jornadaId: string): boolean {
  const { asistencias } = estadoGrupos();
  return asistencias.some((a) => a.jornada_id === jornadaId);
}

export function confirmarUbicacionJornadaConGPS(
  jornadaId: string,
  lectura: LecturaUbicacion,
): Jornada {
  let { jornadas } = estadoGrupos();
  const existente = obtenerJornadaPorId(jornadaId);
  if (!existente) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró la jornada solicitada.');
  }

  exigirResponsable(existente.grupo_id);

  if (existente.cancelada) {
    throw new ErrorDominio(
      'ERR_JORNADA_CANCELADA',
      'No se puede actualizar la ubicación de una jornada cancelada.',
    );
  }

  if (!existente.gps_habilitado) {
    throw new ErrorDominio('ERR_VALIDACION', 'Esta jornada no utiliza validación por ubicación.');
  }

  const actualizada: Jornada = {
    ...existente,
    ref_latitud: lectura.latitud,
    ref_longitud: lectura.longitud,
    ref_ubicacion_en: aISOConOffset(),
    ref_precision_metros: lectura.precision_metros,
    ref_origen: 'gps',
    ref_direccion: lectura.lugar ?? existente.ref_direccion,
  };

  jornadas = jornadas.map((j) => (j.id === jornadaId ? actualizada : j));
  guardarEstadoGrupos({ jornadas });
  return actualizada;
}

export function obtenerParticipantesActivos(grupoId: string): IntegranteConUsuario[] {
  return obtenerIntegrantesActivos(grupoId).filter((i) => i.rol === 'participante');
}

export function obtenerAsistenciasDeJornada(jornadaId: string): Asistencia[] {
  const { asistencias } = estadoGrupos();
  return asistencias.filter((a) => a.jornada_id === jornadaId);
}

export function obtenerResumenAsistenciaJornada(jornadaId: string): {
  presentes: number;
  ausentesJustificadas: number;
  sinRegistrar: number;
  totalParticipantes: number;
} {
  const jornada = obtenerJornadaPorId(jornadaId);
  if (!jornada) {
    return { presentes: 0, ausentesJustificadas: 0, sinRegistrar: 0, totalParticipantes: 0 };
  }

  const participantes = obtenerParticipantesActivos(jornada.grupo_id);
  const mapaAsistencias = new Map(
    obtenerAsistenciasDeJornada(jornadaId).map((a) => [a.participante_id, a]),
  );

  let presentes = 0;
  let ausentesJustificadas = 0;

  for (const participante of participantes) {
    const registro = mapaAsistencias.get(participante.usuario_id);
    if (registro?.estado === 'presente') {
      presentes += 1;
    } else if (registro?.estado === 'ausente' || registro?.estado === 'justificada') {
      ausentesJustificadas += 1;
    }
  }

  const totalParticipantes = participantes.length;
  const sinRegistrar = Math.max(0, totalParticipantes - presentes - ausentesJustificadas);

  return { presentes, ausentesJustificadas, sinRegistrar, totalParticipantes };
}

export function tieneHorasIncompletas(jornada: Jornada, asistencia: Asistencia): boolean {
  return (
    jornada.control_horas &&
    asistencia.estado === 'presente' &&
    (!asistencia.hora_entrada || !asistencia.hora_salida)
  );
}

export function contarPendientesValidacion(jornadaId: string): number {
  const { asistencias } = estadoGrupos();
  const jornada = obtenerJornadaPorId(jornadaId);
  if (!jornada || !jornada.requiere_validacion) {
    return 0;
  }
  return asistencias.filter(
    (a) => a.jornada_id === jornadaId && a.estado_validacion === 'pendiente',
  ).length;
}

export function aprobarAsistencia(asistenciaId: string): Asistencia {
  let { asistencias } = estadoGrupos();
  const existente = asistencias.find((a) => a.id === asistenciaId);
  if (!existente) {
    throw new ErrorDominio('ERR_VALIDACION', 'No se encontró el registro de asistencia.');
  }

  const jornada = obtenerJornadaPorId(existente.jornada_id);
  if (!jornada) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró la jornada solicitada.');
  }

  const actual = exigirResponsable(jornada.grupo_id);

  if (jornada.cancelada) {
    throw new ErrorDominio(
      'ERR_JORNADA_CANCELADA',
      'No se pueden aprobar registros de una jornada cancelada.',
    );
  }

  if (existente.participante_id === actual.id) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No puedes aprobar tu propio registro.');
  }

  if (tieneHorasIncompletas(jornada, existente)) {
    throw new ErrorDominio(
      'ERR_VALIDACION',
      'Completa la hora de salida antes de aprobar.',
    );
  }

  const ahoraISO = aISOConOffset();
  const actualizada: Asistencia = {
    ...existente,
    estado_validacion: 'aprobado',
    validado_por: actual.id,
    actualizado_por: actual.id,
    actualizado_en: ahoraISO,
  };

  asistencias = asistencias.map((a) => (a.id === asistenciaId ? actualizada : a));

  crearNotificacion({
    usuario_id: existente.participante_id,
    jornada_id: jornada.id,
    tipo_evento: 'horas_actualizadas',
    clave_unica: `horas_actualizadas:${actualizada.id}:${actualizada.actualizado_en}`,
    titulo: 'Registro aprobado',
    mensaje: `Tu registro en ${jornada.titulo} fue aprobado.`,
  });

  guardarEstadoGrupos({ asistencias });
  return actualizada;
}

export function aprobarCompletos(jornadaId: string): {
  aprobados: number;
  omitidos: number;
} {
  let { asistencias } = estadoGrupos();
  const jornada = obtenerJornadaPorId(jornadaId);
  if (!jornada) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró la jornada solicitada.');
  }

  const actual = exigirResponsable(jornada.grupo_id);

  if (jornada.cancelada) {
    throw new ErrorDominio(
      'ERR_JORNADA_CANCELADA',
      'No se pueden aprobar registros de una jornada cancelada.',
    );
  }

  const ahoraISO = aISOConOffset();
  let aprobados = 0;
  let omitidos = 0;

  asistencias = asistencias.map((item) => {
    if (item.jornada_id !== jornadaId || item.estado_validacion !== 'pendiente') {
      return item;
    }

    if (item.participante_id === actual.id || tieneHorasIncompletas(jornada, item)) {
      omitidos += 1;
      return item;
    }

    aprobados += 1;
    crearNotificacion({
      usuario_id: item.participante_id,
      jornada_id: jornada.id,
      tipo_evento: 'horas_actualizadas',
      clave_unica: `horas_actualizadas:${item.id}:${ahoraISO}`,
      titulo: 'Registro aprobado',
      mensaje: `Tu registro en ${jornada.titulo} fue aprobado.`,
    });
    return {
      ...item,
      estado_validacion: 'aprobado',
      validado_por: actual.id,
      actualizado_por: actual.id,
      actualizado_en: ahoraISO,
    };
  });

  if (aprobados > 0) {
    guardarEstadoGrupos({ asistencias });
  }

  return { aprobados, omitidos };
}

export type PeriodoReporte = '7d' | 'mes' | 'todo' | 'personalizado';

/** Fechas (YYYY-MM-DD, zona El Salvador) que abarca un periodo de reporte; null = sin limite. */
export function rangoDePeriodo(filtro: {
  periodo: PeriodoReporte;
  desde?: string;
  hasta?: string;
}): { fechaDesde: string | null; fechaHasta: string | null } {
  const hoy = fechaEnZona();
  if (filtro.periodo === '7d') {
    return { fechaDesde: dayjs(hoy).subtract(6, 'day').format('YYYY-MM-DD'), fechaHasta: hoy };
  }
  if (filtro.periodo === 'mes') {
    return { fechaDesde: `${hoy.slice(0, 7)}-01`, fechaHasta: hoy };
  }
  if (filtro.periodo === 'personalizado') {
    return { fechaDesde: filtro.desde?.trim() || null, fechaHasta: filtro.hasta?.trim() || null };
  }
  return { fechaDesde: null, fechaHasta: null };
}

export function obtenerMiAsistenciaEnJornada(jornadaId: string): Asistencia | undefined {
  const { asistencias, sesionActual } = estadoGrupos();
  if (!sesionActual) {
    return undefined;
  }
  return asistencias.find(
    (a) => a.jornada_id === jornadaId && a.participante_id === sesionActual?.id,
  );
}

export function obtenerResponsableDeGrupo(grupoId: string): UsuarioCuenta | undefined {
  const { usuarios, integrantes } = estadoGrupos();
  const integrante = integrantes.find(
    (i) => i.grupo_id === grupoId && i.rol === 'responsable' && i.retirado_en === null,
  );
  if (!integrante) {
    return undefined;
  }
  return usuarios.find((u) => u.id === integrante.usuario_id);
}

export function obtenerMisGruposParaHistorial(): Array<{ grupo: Grupo; retirado: boolean }> {
  const { grupos, integrantes, sesionActual } = estadoGrupos();
  if (!sesionActual) {
    return [];
  }

  const porGrupo = new Map<string, { grupo: Grupo; retirado: boolean }>();
  for (const membresia of integrantes) {
    if (membresia.usuario_id !== sesionActual.id) {
      continue;
    }
    // Mi historial es de participación: un responsable activo no aparece como grupo del historial.
    if (membresia.rol === 'responsable' && membresia.retirado_en === null) {
      continue;
    }
    const grupo = grupos.find((g) => g.id === membresia.grupo_id);
    if (!grupo) {
      continue;
    }
    const previo = porGrupo.get(grupo.id);
    const retirado = membresia.retirado_en !== null;
    if (!previo || (previo.retirado && !retirado)) {
      porGrupo.set(grupo.id, { grupo, retirado });
    }
  }

  return Array.from(porGrupo.values());
}

export function obtenerMiHistorial(grupoId?: string): ResumenMiHistorial {
  const { grupos, integrantes, jornadas, asistencias, sesionActual } = estadoGrupos();
  if (!sesionActual) {
    return {
      registros: [],
      presentes: 0,
      justificadas: 0,
      ausentes: 0,
      tasaAsistencia: null,
      aplicaControlHoras: false,
      minutosRegistrados: 0,
      minutosReconocidos: 0,
      minutosPendientes: 0,
    };
  }

  const misMembresias = integrantes.filter((i) => i.usuario_id === sesionActual?.id);
  const retiradosPorGrupo = new Map<string, boolean>();
  for (const m of misMembresias) {
    const activo = m.retirado_en === null;
    const previo = retiradosPorGrupo.get(m.grupo_id);
    if (previo === undefined) {
      retiradosPorGrupo.set(m.grupo_id, !activo);
    } else if (activo) {
      retiradosPorGrupo.set(m.grupo_id, false);
    }
  }

  const esResponsableActivoEn = (grupoId: string): boolean =>
    integrantes.some(
      (i) =>
        i.usuario_id === sesionActual?.id &&
        i.grupo_id === grupoId &&
        i.rol === 'responsable' &&
        i.retirado_en === null,
    );

  const registros: RegistroHistorial[] = asistencias
    .filter((a) => a.participante_id === sesionActual?.id)
    .map((asistencia) => {
      const jornada = jornadas.find((j) => j.id === asistencia.jornada_id);
      if (!jornada) {
        return null;
      }
      if (grupoId && jornada.grupo_id !== grupoId) {
        return null;
      }
      const grupo = grupos.find((g) => g.id === jornada.grupo_id);
      if (!grupo || esResponsableActivoEn(grupo.id)) {
        return null;
      }
      return {
        asistencia,
        jornada,
        grupo,
        retiradoDelGrupo: retiradosPorGrupo.get(grupo.id) ?? false,
      };
    })
    .filter((item): item is RegistroHistorial => item !== null)
    .sort((a, b) => b.jornada.inicio_en.localeCompare(a.jornada.inicio_en));

  let presentes = 0;
  let justificadas = 0;
  let ausentes = 0;
  let minutosRegistrados = 0;
  let minutosReconocidos = 0;
  let minutosPendientes = 0;
  let aplicaControlHoras = false;

  if (grupoId) {
    const grupoSeleccionado = obtenerGrupoPorId(grupoId);
    aplicaControlHoras = Boolean(grupoSeleccionado?.control_horas);
  }

  for (const item of registros) {
    if (item.jornada.cancelada) {
      continue;
    }
    if (item.jornada.control_horas) {
      aplicaControlHoras = true;
    }

    const reg = item.asistencia;
    if (reg.estado === 'presente') {
      presentes += 1;
      const registrados = reg.duracion_minutos ?? 0;
      const reconocidos = reg.minutos_reconocidos ?? registrados;
      minutosRegistrados += registrados;
      if (reg.estado_validacion === 'pendiente') {
        minutosPendientes += reconocidos;
      } else {
        minutosReconocidos += reconocidos;
      }
    } else if (reg.estado === 'justificada') {
      justificadas += 1;
    } else if (reg.estado === 'ausente') {
      ausentes += 1;
    }
  }

  const totalEvaluadas = presentes + justificadas + ausentes;
  const tasaAsistencia =
    totalEvaluadas > 0 ? Math.round((presentes / totalEvaluadas) * 100) : null;

  return {
    registros,
    presentes,
    justificadas,
    ausentes,
    tasaAsistencia,
    aplicaControlHoras,
    minutosRegistrados,
    minutosReconocidos,
    minutosPendientes,
  };
}

