import dayjs from 'dayjs';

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
  RADIO_POR_DEFECTO_METROS,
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

export function iniciarSesion(correo: string, contrasena: string): UsuarioCuenta {
  const { usuarios } = estadoGrupos();
  let { sesionActual } = estadoGrupos();
  const correoNormalizado = correo.trim().toLowerCase();
  if (contrasena.length < 6) {
    throw new ErrorDominio('ERR_CREDENCIALES', 'La contraseña debe tener al menos 6 caracteres.');
  }

  const encontrado = usuarios.find((u) => u.correo.toLowerCase() === correoNormalizado);
  if (!encontrado) {
    throw new ErrorDominio(
      'ERR_CREDENCIALES',
      'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.',
    );
  }

  sesionActual = encontrado;
  guardarEstadoGrupos({ sesionActual });
  return encontrado;
}

export function crearCuenta(nombre: string, correo: string, contrasena: string): UsuarioCuenta {
  let { usuarios, sesionActual } = estadoGrupos();
  const nombreLimpio = nombre.trim();
  const correoNormalizado = correo.trim().toLowerCase();

  if (!nombreLimpio) {
    throw new ErrorDominio('ERR_CREDENCIALES', 'Ingresa tu nombre completo.');
  }
  if (contrasena.length < 6) {
    throw new ErrorDominio('ERR_CREDENCIALES', 'La contraseña debe tener al menos 6 caracteres.');
  }

  const yaExiste = usuarios.some((u) => u.correo.toLowerCase() === correoNormalizado);
  if (yaExiste) {
    throw new ErrorDominio('ERR_CORREO_DUPLICADO', 'Ya existe una cuenta registrada con ese correo.');
  }

  const nuevoUsuario: UsuarioCuenta = {
    id: `usr-${String(usuarios.length + 1).padStart(2, '0')}`,
    nombre: nombreLimpio,
    correo: correoNormalizado,
    creado_en: dayjs().toISOString(),
  };

  usuarios = [...usuarios, nuevoUsuario];
  sesionActual = nuevoUsuario;
  guardarEstadoGrupos({ usuarios, sesionActual });
  return nuevoUsuario;
}

export function cerrarSesion(): void {
  let { sesionActual } = estadoGrupos();
  sesionActual = null;
  guardarEstadoGrupos({ sesionActual });
}

export function derivarEstadoJornada(jornada: Jornada, ahora = dayjs()): EstadoJornada {
  if (jornada.cancelada) {
    return 'cancelada';
  }
  const inicio = dayjs(jornada.inicio_en);
  const fin = dayjs(jornada.fin_en);
  if (ahora.isBefore(inicio)) {
    return 'programada';
  }
  if (ahora.isAfter(fin)) {
    return 'finalizada';
  }
  return 'en_curso';
}

export function obtenerMisGrupos(): ResumenGrupoUsuario[] {
  const { grupos, integrantes, jornadas, sesionActual } = estadoGrupos();
  if (!sesionActual) {
    return [];
  }

  const membresiasActivas = integrantes.filter(
    (i) => i.usuario_id === sesionActual?.id && i.retirado_en === null,
  );

  const resumenes: (ResumenGrupoUsuario | null)[] = membresiasActivas.map((membresia) => {
    const grupo = grupos.find((g) => g.id === membresia.grupo_id);
    if (!grupo) {
      return null;
    }
    const totalIntegrantes = integrantes.filter(
      (i) => i.grupo_id === grupo.id && i.retirado_en === null,
    ).length;
    const jornadasGrupo = jornadas.filter((j) => j.grupo_id === grupo.id);
    const enCurso = jornadasGrupo.find((j) => derivarEstadoJornada(j) === 'en_curso');
    const proxima = jornadasGrupo
      .filter((j) => derivarEstadoJornada(j) === 'programada')
      .sort((a, b) => a.inicio_en.localeCompare(b.inicio_en))[0];

    return {
      grupo,
      rol: membresia.rol,
      totalIntegrantes,
      tieneJornadaEnCurso: Boolean(enCurso),
      proximaJornadaTitulo: enCurso?.titulo ?? proxima?.titulo ?? null,
    };
  });

  return resumenes.filter((item): item is ResumenGrupoUsuario => item !== null);
}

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

export function crearGrupo(datos: { nombre: string; descripcion?: string }): Grupo {
  const { sesionActual } = estadoGrupos();
  let { grupos, integrantes } = estadoGrupos();
  if (!sesionActual) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'Debes iniciar sesión para crear un grupo.');
  }

  const nombreLimpio = datos.nombre.trim();
  const descripcionLimpia = datos.descripcion?.trim() ?? '';
  const ahora = dayjs().toISOString();

  const nuevoGrupo: Grupo = {
    id: `grp-${String(grupos.length + 1).padStart(2, '0')}`,
    nombre: nombreLimpio,
    descripcion: descripcionLimpia ? descripcionLimpia : null,
    modalidad_asistencia: 'manual',
    control_horas: false,
    gps_habilitado: false,
    modo_fotos: 'no_permitidas',
    requiere_validacion: false,
    notificaciones_habilitadas: false,
    creado_por: sesionActual.id,
    creado_en: ahora,
  };

  const nuevaMembresia: IntegranteGrupo = {
    id: `int-${String(integrantes.length + 1).padStart(2, '0')}`,
    grupo_id: nuevoGrupo.id,
    usuario_id: sesionActual.id,
    rol: 'responsable',
    unido_en: ahora,
    retirado_en: null,
  };

  grupos = [nuevoGrupo, ...grupos];
  integrantes = [...integrantes, nuevaMembresia];
  guardarEstadoGrupos({ grupos, integrantes });
  return nuevoGrupo;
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

export function actualizarConfiguracionGrupo(
  grupoId: string,
  config: {
    modalidad_asistencia: ModalidadAsistencia;
    control_horas: boolean;
    gps_habilitado: boolean;
    modo_fotos?: ModoFotos;
    requiere_validacion?: boolean;
    notificaciones_habilitadas?: boolean;
  },
): Grupo {
  let { grupos } = estadoGrupos();
  exigirResponsable(grupoId);

  const gpsFinal = config.modalidad_asistencia === 'qr' ? config.gps_habilitado : false;
  let actualizado: Grupo | undefined;

  grupos = grupos.map((g) => {
    if (g.id !== grupoId) {
      return g;
    }
    actualizado = {
      ...g,
      modalidad_asistencia: config.modalidad_asistencia,
      control_horas: config.control_horas,
      gps_habilitado: gpsFinal,
      modo_fotos: config.modo_fotos ?? g.modo_fotos,
      requiere_validacion: config.requiere_validacion ?? g.requiere_validacion,
      notificaciones_habilitadas:
        config.notificaciones_habilitadas ?? g.notificaciones_habilitadas,
    };
    return actualizado;
  });

  if (!actualizado) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró el grupo solicitado.');
  }

  guardarEstadoGrupos({ grupos });
  return actualizado;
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

export function agregarIntegrantePorCorreo(
  grupoId: string,
  correo: string,
  rol: RolGrupo,
): IntegranteConUsuario {
  const { usuarios } = estadoGrupos();
  let { integrantes } = estadoGrupos();
  exigirResponsable(grupoId);

  const correoNormalizado = correo.trim().toLowerCase();
  const usuario = usuarios.find((u) => u.correo.toLowerCase() === correoNormalizado);

  if (!usuario) {
    throw new ErrorDominio(
      'ERR_USUARIO_NO_ENCONTRADO',
      'No existe una cuenta registrada con ese correo.',
    );
  }

  const yaActivo = integrantes.some(
    (i) => i.grupo_id === grupoId && i.usuario_id === usuario.id && i.retirado_en === null,
  );

  if (yaActivo) {
    throw new ErrorDominio('ERR_YA_ES_INTEGRANTE', 'Esta persona ya pertenece al grupo.');
  }

  const nuevo: IntegranteGrupo = {
    id: `int-${String(integrantes.length + 1).padStart(2, '0')}`,
    grupo_id: grupoId,
    usuario_id: usuario.id,
    rol,
    unido_en: dayjs().toISOString(),
    retirado_en: null,
  };

  integrantes = [...integrantes, nuevo];
  guardarEstadoGrupos({ integrantes });
  return { ...nuevo, usuario };
}

function contarResponsablesActivos(grupoId: string): number {
  const { integrantes } = estadoGrupos();
  return integrantes.filter(
    (i) => i.grupo_id === grupoId && i.retirado_en === null && i.rol === 'responsable',
  ).length;
}

export function cambiarRolIntegrante(
  grupoId: string,
  integranteId: string,
  nuevoRol: RolGrupo,
): void {
  let { integrantes } = estadoGrupos();
  exigirResponsable(grupoId);

  const objetivo = integrantes.find(
    (i) => i.id === integranteId && i.grupo_id === grupoId && i.retirado_en === null,
  );

  if (!objetivo || objetivo.rol === nuevoRol) {
    return;
  }

  if (objetivo.rol === 'responsable' && nuevoRol === 'participante') {
    if (contarResponsablesActivos(grupoId) <= 1) {
      throw new ErrorDominio(
        'ERR_ULTIMO_RESPONSABLE',
        'Debe quedar al menos un responsable en el grupo.',
      );
    }
  }

  integrantes = integrantes.map((i) => (i.id === integranteId ? { ...i, rol: nuevoRol } : i));
  guardarEstadoGrupos({ integrantes });
}

export function retirarIntegrante(grupoId: string, integranteId: string): void {
  let { integrantes } = estadoGrupos();
  const actual = exigirResponsable(grupoId);

  const objetivo = integrantes.find(
    (i) => i.id === integranteId && i.grupo_id === grupoId && i.retirado_en === null,
  );

  if (!objetivo) {
    return;
  }

  if (objetivo.rol === 'responsable' && contarResponsablesActivos(grupoId) <= 1) {
    throw new ErrorDominio(
      'ERR_ULTIMO_RESPONSABLE',
      'Debe quedar al menos un responsable en el grupo.',
    );
  }

  const ahora = dayjs().toISOString();
  integrantes = integrantes.map((i) =>
    i.id === integranteId ? { ...i, retirado_en: ahora } : i,
  );

  // Si se retiró a sí mismo, no rompe la lista: la UI detecta pérdida de rol.
  void actual;
  guardarEstadoGrupos({ integrantes });
}

/**
 * El responsable actual sale del grupo. Si es el ultimo responsable activo,
 * primero asciende a `sucesorIntegranteId` y despues se retira, en un solo
 * paso: el grupo nunca queda sin responsable (`ERR_ULTIMO_RESPONSABLE`).
 */
export function salirDelGrupo(grupoId: string, sucesorIntegranteId?: string): void {
  let { integrantes } = estadoGrupos();
  const actual = exigirResponsable(grupoId);
  const miMembresia = integrantes.find(
    (i) => i.grupo_id === grupoId && i.usuario_id === actual.id && i.retirado_en === null,
  );
  if (!miMembresia) {
    return;
  }

  const soyUltimoResponsable = contarResponsablesActivos(grupoId) <= 1;
  let sucesorId: string | null = null;

  if (soyUltimoResponsable) {
    const sucesor = integrantes.find(
      (i) =>
        i.id === sucesorIntegranteId &&
        i.grupo_id === grupoId &&
        i.retirado_en === null &&
        i.id !== miMembresia.id,
    );
    if (!sucesor) {
      throw new ErrorDominio(
        'ERR_ULTIMO_RESPONSABLE',
        'Elige quién quedará como responsable antes de salir.',
      );
    }
    sucesorId = sucesor.id;
  }

  const ahora = dayjs().toISOString();
  integrantes = integrantes.map((i) => {
    if (i.id === sucesorId) {
      return { ...i, rol: 'responsable' };
    }
    if (i.id === miMembresia.id) {
      return { ...i, retirado_en: ahora };
    }
    return i;
  });
  guardarEstadoGrupos({ integrantes });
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

function validarRangoHorarioJornada(fecha: string, horaInicio: string, horaFin: string): {
  inicioISO: string;
  finISO: string;
} {
  let inicio: Date;
  let fin: Date;

  try {
    inicio = fechaHoraEnZona(fecha, horaInicio);
    fin = fechaHoraEnZona(fecha, horaFin);
  } catch {
    throw new ErrorDominio(
      'ERR_HORA_INVALIDA',
      'Ingresa una fecha (AAAA-MM-DD) y horas válidas (HH:mm).',
    );
  }

  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) {
    throw new ErrorDominio(
      'ERR_HORA_INVALIDA',
      'La fecha o las horas ingresadas no tienen un formato válido.',
    );
  }

  if (fechaEnZona(inicio) !== fechaEnZona(fin)) {
    throw new ErrorDominio(
      'ERR_HORA_INVALIDA',
      'La jornada debe iniciar y finalizar el mismo día calendario.',
    );
  }

  if (fin.getTime() <= inicio.getTime()) {
    throw new ErrorDominio(
      'ERR_HORA_INVALIDA',
      'La hora de fin debe ser posterior a la hora de inicio.',
    );
  }

  return {
    inicioISO: aISOConOffset(inicio),
    finISO: aISOConOffset(fin),
  };
}

export function crearJornada(
  grupoId: string,
  datos: {
    titulo: string;
    descripcion: string;
    fecha: string;
    horaInicio: string;
    horaFin: string;
    refLatitud?: number | null;
    refLongitud?: number | null;
    refUbicacionEn?: string | null;
    refPrecisionMetros?: number | null;
    refOrigen?: OrigenUbicacion | null;
    refDireccion?: string | null;
    refRadioMetros?: number;
  },
): Jornada {
  let { jornadas } = estadoGrupos();
  const actual = exigirResponsable(grupoId);
  const grupo = obtenerGrupoPorId(grupoId);
  if (!grupo) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró el grupo solicitado.');
  }

  const tituloLimpio = datos.titulo.trim();
  const descripcionLimpia = datos.descripcion.trim();
  if (!tituloLimpio || !descripcionLimpia) {
    throw new ErrorDominio('ERR_VALIDACION', 'El título y la descripción son obligatorios.');
  }

  if (grupo.gps_habilitado && (datos.refLatitud == null || datos.refLongitud == null)) {
    throw new ErrorDominio('ERR_VALIDACION', 'Captura la ubicación de la jornada antes de guardar.');
  }

  const radioFinal = datos.refRadioMetros ?? RADIO_POR_DEFECTO_METROS;

  const { inicioISO, finISO } = validarRangoHorarioJornada(
    datos.fecha,
    datos.horaInicio,
    datos.horaFin,
  );

  const nueva: Jornada = {
    id: `jor-${String(jornadas.length + 1).padStart(2, '0')}`,
    grupo_id: grupoId,
    titulo: tituloLimpio,
    descripcion: descripcionLimpia,
    inicio_en: inicioISO,
    fin_en: finISO,
    cancelada: false,
    modalidad_asistencia: grupo.modalidad_asistencia,
    control_horas: grupo.control_horas,
    gps_habilitado: grupo.gps_habilitado,
    modo_fotos: grupo.modo_fotos,
    requiere_validacion: grupo.requiere_validacion,
    notificaciones_habilitadas: grupo.notificaciones_habilitadas,
    ref_latitud: grupo.gps_habilitado ? (datos.refLatitud ?? null) : null,
    ref_longitud: grupo.gps_habilitado ? (datos.refLongitud ?? null) : null,
    ref_ubicacion_en:
      grupo.gps_habilitado ? (datos.refUbicacionEn ?? aISOConOffset()) : null,
    ref_precision_metros: grupo.gps_habilitado ? (datos.refPrecisionMetros ?? null) : null,
    ref_origen: grupo.gps_habilitado ? (datos.refOrigen ?? 'gps') : null,
    ref_direccion: grupo.gps_habilitado ? (datos.refDireccion ?? null) : null,
    ref_radio_metros: radioFinal,
    creado_por: actual.id,
    creado_en: aISOConOffset(),
  };

  jornadas = [nueva, ...jornadas];
  guardarEstadoGrupos({ jornadas });
  return nueva;
}

export function editarJornada(
  jornadaId: string,
  datos: {
    titulo: string;
    descripcion: string;
    fecha: string;
    horaInicio: string;
    horaFin: string;
    refLatitud?: number | null;
    refLongitud?: number | null;
    refUbicacionEn?: string | null;
    refPrecisionMetros?: number | null;
    refOrigen?: OrigenUbicacion | null;
    refDireccion?: string | null;
    refRadioMetros?: number;
  },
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
      'No se puede editar una jornada que ya fue cancelada.',
    );
  }

  const tituloLimpio = datos.titulo.trim();
  const descripcionLimpia = datos.descripcion.trim();
  if (!tituloLimpio || !descripcionLimpia) {
    throw new ErrorDominio('ERR_VALIDACION', 'El título y la descripción son obligatorios.');
  }

  const refLatFinal = datos.refLatitud !== undefined ? datos.refLatitud : existente.ref_latitud;
  const refLngFinal = datos.refLongitud !== undefined ? datos.refLongitud : existente.ref_longitud;
  const refFechaFinal =
    datos.refUbicacionEn !== undefined ? datos.refUbicacionEn : existente.ref_ubicacion_en;
  const refPrecisionFinal =
    datos.refPrecisionMetros !== undefined
      ? datos.refPrecisionMetros
      : existente.ref_precision_metros;
  const refOrigenFinal =
    datos.refOrigen !== undefined ? datos.refOrigen : existente.ref_origen;
  const refDireccionFinal =
    datos.refDireccion !== undefined ? datos.refDireccion : existente.ref_direccion;
  const refRadioFinal =
    datos.refRadioMetros !== undefined ? datos.refRadioMetros : existente.ref_radio_metros;

  if (existente.gps_habilitado && (refLatFinal == null || refLngFinal == null)) {
    throw new ErrorDominio('ERR_VALIDACION', 'Captura la ubicación de la jornada antes de guardar.');
  }

  const { inicioISO, finISO } = validarRangoHorarioJornada(
    datos.fecha,
    datos.horaInicio,
    datos.horaFin,
  );

  const cambioHorario = inicioISO !== existente.inicio_en || finISO !== existente.fin_en;
  if (cambioHorario && jornadaTieneRegistros(jornadaId)) {
    throw new ErrorDominio(
      'ERR_HORARIO_BLOQUEADO',
      'Ya existen registros de asistencia en esta jornada; el horario quedó fijo.',
    );
  }

  const actualizada: Jornada = {
    ...existente,
    titulo: tituloLimpio,
    descripcion: descripcionLimpia,
    inicio_en: inicioISO,
    fin_en: finISO,
    ref_latitud: existente.gps_habilitado ? refLatFinal : null,
    ref_longitud: existente.gps_habilitado ? refLngFinal : null,
    ref_ubicacion_en: existente.gps_habilitado ? refFechaFinal : null,
    ref_precision_metros: existente.gps_habilitado ? refPrecisionFinal : null,
    ref_origen: existente.gps_habilitado ? (refOrigenFinal ?? 'gps') : null,
    ref_direccion: existente.gps_habilitado ? refDireccionFinal : null,
    ref_radio_metros: refRadioFinal,
  };

  jornadas = jornadas.map((j) => (j.id === jornadaId ? actualizada : j));
  guardarEstadoGrupos({ jornadas });
  return actualizada;
}

export function cancelarJornada(jornadaId: string): Jornada {
  let { jornadas } = estadoGrupos();
  const existente = obtenerJornadaPorId(jornadaId);
  if (!existente) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró la jornada solicitada.');
  }

  exigirResponsable(existente.grupo_id);

  const actualizada: Jornada = { ...existente, cancelada: true };
  jornadas = jornadas.map((j) => (j.id === jornadaId ? actualizada : j));
  guardarEstadoGrupos({ jornadas });
  return actualizada;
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

export function guardarAsistenciasManual(
  jornadaId: string,
  cambios: Array<{
    participanteId: string;
    estado: EstadoAsistencia | null;
    motivoAusencia?: string | null;
  }>,
): void {
  let { asistencias } = estadoGrupos();
  const jornada = obtenerJornadaPorId(jornadaId);
  if (!jornada) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró la jornada solicitada.');
  }

  const actual = exigirResponsable(jornada.grupo_id);

  if (jornada.cancelada) {
    throw new ErrorDominio(
      'ERR_JORNADA_CANCELADA',
      'No es posible registrar asistencia en una jornada cancelada.',
    );
  }

  for (const cambio of cambios) {
    if (cambio.estado === 'justificada' && !cambio.motivoAusencia?.trim()) {
      throw new ErrorDominio(
        'ERR_MOTIVO_OBLIGATORIO',
        'Toda ausencia justificada debe incluir un motivo.',
      );
    }
  }

  const ahoraISO = aISOConOffset();
  const siguientes = new Map(
    asistencias
      .filter((a) => a.jornada_id === jornadaId)
      .map((a) => [a.participante_id, a]),
  );

  const eventosNotificacion: Array<{
    participanteId: string;
    asistenciaId: string;
    estado: EstadoAsistencia;
    actualizadoEn: string;
  }> = [];

  for (const cambio of cambios) {
    if (cambio.estado === null) {
      siguientes.delete(cambio.participanteId);
      continue;
    }

    const previa = siguientes.get(cambio.participanteId);
    const motivoLimpio =
      cambio.estado === 'justificada' ? (cambio.motivoAusencia?.trim() ?? null) : null;
    const huboCambio =
      !previa ||
      previa.estado !== cambio.estado ||
      (previa.motivo_ausencia ?? null) !== motivoLimpio;
    const esPresente = cambio.estado === 'presente';

    const estadoValidacion = huboCambio
      ? jornada.requiere_validacion
        ? 'pendiente'
        : 'aprobado'
      : (previa?.estado_validacion ?? (jornada.requiere_validacion ? 'pendiente' : 'aprobado'));

    const validadoPor = huboCambio
      ? jornada.requiere_validacion
        ? null
        : cambio.participanteId !== actual.id
          ? actual.id
          : null
      : (previa?.validado_por ?? null);

    const registroActualizado: Asistencia = {
      id: previa?.id ?? `asi-${Date.now()}-${cambio.participanteId}`,
      jornada_id: jornadaId,
      participante_id: cambio.participanteId,
      estado: cambio.estado,
      motivo_ausencia: motivoLimpio,
      origen: previa?.origen ?? 'manual',
      hora_entrada: esPresente && jornada.control_horas ? (previa?.hora_entrada ?? null) : null,
      hora_salida: esPresente && jornada.control_horas ? (previa?.hora_salida ?? null) : null,
      duracion_minutos:
        esPresente && jornada.control_horas ? (previa?.duracion_minutos ?? null) : null,
      minutos_reconocidos:
        esPresente && jornada.control_horas ? (previa?.minutos_reconocidos ?? null) : null,
      motivo_ajuste:
        esPresente && jornada.control_horas ? (previa?.motivo_ajuste ?? null) : null,
      estado_validacion: estadoValidacion,
      validado_por: validadoPor,
      actualizado_por: huboCambio ? actual.id : (previa?.actualizado_por ?? actual.id),
      actualizado_en: huboCambio ? ahoraISO : (previa?.actualizado_en ?? ahoraISO),
    };

    siguientes.set(cambio.participanteId, registroActualizado);

    if (huboCambio) {
      eventosNotificacion.push({
        participanteId: cambio.participanteId,
        asistenciaId: registroActualizado.id,
        estado: cambio.estado,
        actualizadoEn: registroActualizado.actualizado_en,
      });
    }
  }

  asistencias = [
    ...asistencias.filter((a) => a.jornada_id !== jornadaId),
    ...Array.from(siguientes.values()),
  ];

  const etiquetasEstado: Record<EstadoAsistencia, string> = {
    presente: 'presente',
    ausente: 'ausente',
    justificada: 'justificada',
  };
  for (const evento of eventosNotificacion) {
    crearNotificacion({
      usuario_id: evento.participanteId,
      jornada_id: jornadaId,
      tipo_evento: 'asistencia_modificada',
      clave_unica: `asistencia_modificada:${evento.asistenciaId}:${evento.actualizadoEn}`,
      titulo: 'Asistencia actualizada',
      mensaje: `Tu registro en ${jornada.titulo} quedó marcado como ${etiquetasEstado[evento.estado]}.`,
    });
  }

  guardarEstadoGrupos({ asistencias });
}

export function ajustarHorasAsistencia(
  jornadaId: string,
  participanteId: string,
  datos: {
    horaEntrada: string;
    horaSalida: string;
    minutosReconocidos: number;
    motivoAjuste?: string;
  },
): Asistencia {
  let { asistencias } = estadoGrupos();
  const jornada = obtenerJornadaPorId(jornadaId);
  if (!jornada) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró la jornada solicitada.');
  }

  const actual = exigirResponsable(jornada.grupo_id);

  if (jornada.cancelada) {
    throw new ErrorDominio(
      'ERR_JORNADA_CANCELADA',
      'No se pueden ajustar horas en una jornada cancelada.',
    );
  }
  if (!jornada.control_horas) {
    throw new ErrorDominio(
      'ERR_VALIDACION',
      'Esta jornada no tiene habilitado el control de horas.',
    );
  }

  const fechaJornada = fechaEnZona(jornada.inicio_en);
  let entrada: Date;
  let salida: Date;

  try {
    entrada = fechaHoraEnZona(fechaJornada, datos.horaEntrada);
    salida = fechaHoraEnZona(fechaJornada, datos.horaSalida);
  } catch {
    throw new ErrorDominio('ERR_HORA_INVALIDA', 'Ingresa horas válidas en formato HH:mm.');
  }

  const inicioJornada = new Date(jornada.inicio_en).getTime();
  const finJornada = new Date(jornada.fin_en).getTime();
  const ahoraMs = Date.now();

  if (salida.getTime() <= entrada.getTime()) {
    throw new ErrorDominio(
      'ERR_HORA_INVALIDA',
      'La hora de salida debe ser posterior a la hora de entrada.',
    );
  }

  if (entrada.getTime() < inicioJornada || salida.getTime() > finJornada) {
    throw new ErrorDominio(
      'ERR_HORA_INVALIDA',
      'Las horas deben estar dentro del intervalo de la jornada.',
    );
  }

  if (entrada.getTime() > ahoraMs || salida.getTime() > ahoraMs) {
    throw new ErrorDominio('ERR_HORA_INVALIDA', 'No puedes registrar horas futuras.');
  }

  const solapa = asistencias.some((otra) => {
    if (
      otra.jornada_id === jornadaId ||
      otra.participante_id !== participanteId ||
      otra.estado !== 'presente' ||
      !otra.hora_entrada ||
      !otra.hora_salida
    ) {
      return false;
    }
    const otraJornada = obtenerJornadaPorId(otra.jornada_id);
    if (!otraJornada || otraJornada.cancelada) {
      return false;
    }
    const oIni = new Date(otra.hora_entrada).getTime();
    const oFin = new Date(otra.hora_salida).getTime();
    return entrada.getTime() < oFin && salida.getTime() > oIni;
  });

  if (solapa) {
    throw new ErrorDominio(
      'ERR_SOLAPAMIENTO_HORAS',
      'El horario ingresado se solapa con otra jornada del mismo participante.',
    );
  }

  const duracionMinutos = Math.floor((salida.getTime() - entrada.getTime()) / 60000);
  if (
    Number.isNaN(datos.minutosReconocidos) ||
    datos.minutosReconocidos < 0 ||
    datos.minutosReconocidos > duracionMinutos
  ) {
    throw new ErrorDominio(
      'ERR_VALIDACION',
      `El tiempo reconocido debe estar entre 0 y ${duracionMinutos} minutos.`,
    );
  }

  const motivoLimpio = datos.motivoAjuste?.trim() ?? '';
  if (datos.minutosReconocidos < duracionMinutos && !motivoLimpio) {
    throw new ErrorDominio(
      'ERR_MOTIVO_OBLIGATORIO',
      'Debes indicar el motivo cuando el tiempo reconocido sea menor a la duración calculada.',
    );
  }

  const previa = asistencias.find(
    (a) => a.jornada_id === jornadaId && a.participante_id === participanteId,
  );
  const ahoraISO = aISOConOffset();

  const actualizada: Asistencia = {
    id: previa?.id ?? `asi-${Date.now()}-${participanteId}`,
    jornada_id: jornadaId,
    participante_id: participanteId,
    estado: 'presente',
    motivo_ausencia: null,
    origen: previa?.origen ?? 'manual',
    hora_entrada: aISOConOffset(entrada),
    hora_salida: aISOConOffset(salida),
    duracion_minutos: duracionMinutos,
    minutos_reconocidos: datos.minutosReconocidos,
    motivo_ajuste: datos.minutosReconocidos < duracionMinutos ? motivoLimpio : null,
    estado_validacion: jornada.requiere_validacion ? 'pendiente' : 'aprobado',
    validado_por:
      jornada.requiere_validacion || participanteId === actual.id ? null : actual.id,
    actualizado_por: actual.id,
    actualizado_en: ahoraISO,
  };

  if (previa) {
    asistencias = asistencias.map((a) => (a.id === previa.id ? actualizada : a));
  } else {
    asistencias = [...asistencias, actualizada];
  }

  crearNotificacion({
    usuario_id: participanteId,
    jornada_id: jornadaId,
    tipo_evento: 'horas_actualizadas',
    clave_unica: `horas_actualizadas:${actualizada.id}:${actualizada.actualizado_en}`,
    titulo: 'Horas actualizadas',
    mensaje: `Se registraron ${datos.minutosReconocidos} min reconocidos en ${jornada.titulo}.`,
  });

  guardarEstadoGrupos({ asistencias });
  return actualizada;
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

export function obtenerCodigoQRVigente(jornadaId: string): CodigoQR | undefined {
  const { codigosQR } = estadoGrupos();
  return codigosQR.find(
    (c) => c.jornada_id === jornadaId && c.revocado_en === null,
  );
}

export function generarCodigoQR(jornadaId: string, caducidadMinutos: 5 | 10 | 15 | 30): CodigoQR {
  let { codigosQR } = estadoGrupos();
  const jornada = obtenerJornadaPorId(jornadaId);
  if (!jornada) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró la jornada solicitada.');
  }

  const actual = exigirResponsable(jornada.grupo_id);

  if (jornada.cancelada) {
    throw new ErrorDominio(
      'ERR_JORNADA_CANCELADA',
      'No se puede generar un código QR para una jornada cancelada.',
    );
  }

  const estado = derivarEstadoJornada(jornada);
  if (estado !== 'en_curso') {
    throw new ErrorDominio(
      'ERR_VALIDACION',
      'Solo puedes generar un código QR mientras la jornada está en curso.',
    );
  }

  const ahora = new Date();
  const ahoraISO = aISOConOffset(ahora);
  const expiraCandidato = new Date(ahora.getTime() + caducidadMinutos * 60000);
  const finJornada = new Date(jornada.fin_en);
  const expiraFinal = expiraCandidato.getTime() <= finJornada.getTime() ? expiraCandidato : finJornada;

  codigosQR = codigosQR.map((c) =>
    c.jornada_id === jornadaId && c.revocado_en === null ? { ...c, revocado_en: ahoraISO } : c,
  );

  const sufijo = Math.random().toString(16).slice(2, 10).toUpperCase();
  const nuevo: CodigoQR = {
    id: `qr-${Date.now()}`,
    jornada_id: jornadaId,
    codigo_hash: `RA-${jornadaId.toUpperCase()}-${sufijo}`,
    expira_en: aISOConOffset(expiraFinal),
    revocado_en: null,
    generado_por: actual.id,
    creado_en: ahoraISO,
  };

  codigosQR = [nuevo, ...codigosQR];
  guardarEstadoGrupos({ codigosQR });
  return nuevo;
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

export function obtenerReporteGrupo(
  grupoId: string,
  filtro: {
    periodo: PeriodoReporte;
    desde?: string;
    hasta?: string;
  },
): ResumenReporteGrupo {
  const { jornadas, asistencias } = estadoGrupos();
  exigirResponsable(grupoId);

  const { fechaDesde, fechaHasta } = rangoDePeriodo(filtro);

  const jornadasValidas = jornadas.filter((j) => {
    if (j.grupo_id !== grupoId || j.cancelada) {
      return false;
    }
    const fechaJ = fechaEnZona(j.inicio_en);
    if (fechaDesde && fechaJ < fechaDesde) {
      return false;
    }
    if (fechaHasta && fechaJ > fechaHasta) {
      return false;
    }
    return true;
  });

  const idsJornadas = new Set(jornadasValidas.map((j) => j.id));
  const participantes = obtenerParticipantesActivos(grupoId);

  let totalPresentes = 0;
  let totalJustificadas = 0;
  let totalAusentesSinMotivo = 0;

  const filas: FilaReporteGrupo[] = participantes.map((integrante) => {
    const registros = asistencias.filter(
      (a) => a.participante_id === integrante.usuario_id && idsJornadas.has(a.jornada_id),
    );

    let presentes = 0;
    let ausentesSinMotivo = 0;
    let justificadas = 0;
    const motivosJustificadas: string[] = [];
    let minutosRegistrados = 0;
    let minutosReconocidos = 0;
    let minutosPendientes = 0;

    for (const reg of registros) {
      if (reg.estado === 'presente') {
        presentes += 1;
        const duracion = reg.duracion_minutos ?? 0;
        const reconocidos = reg.minutos_reconocidos ?? duracion;
        minutosRegistrados += duracion;
        if (reg.estado_validacion === 'pendiente') {
          minutosPendientes += reconocidos;
        } else {
          minutosReconocidos += reconocidos;
        }
      } else if (reg.estado === 'justificada') {
        justificadas += 1;
        if (reg.motivo_ausencia?.trim()) {
          motivosJustificadas.push(reg.motivo_ausencia.trim());
        }
      } else if (reg.estado === 'ausente') {
        ausentesSinMotivo += 1;
      }
    }

    totalPresentes += presentes;
    totalJustificadas += justificadas;
    totalAusentesSinMotivo += ausentesSinMotivo;

    const totalEvaluadas = presentes + justificadas + ausentesSinMotivo;
    const tasaAsistencia =
      totalEvaluadas > 0 ? Math.round((presentes / totalEvaluadas) * 100) : null;

    return {
      participante: integrante.usuario,
      presentes,
      ausentesSinMotivo,
      justificadas,
      motivosJustificadas,
      tasaAsistencia,
      minutosRegistrados,
      minutosReconocidos,
      minutosPendientes,
    };
  });

  return {
    totalPresentes,
    totalJustificadas,
    totalAusentesSinMotivo,
    filas,
  };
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

export function registrarAsistenciaQR(
  jornadaId: string,
  codigoSimulado?: 'VALIDO' | 'EXPIRADO' | 'REVOCADO' | 'INVALIDO',
  ubicacion?: LecturaUbicacion,
): ResultadoRegistroQR {
  const { integrantes, sesionActual } = estadoGrupos();
  let { asistencias } = estadoGrupos();
  if (!sesionActual) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'Debes iniciar sesión para registrar asistencia.');
  }

  const jornada = obtenerJornadaPorId(jornadaId);
  if (!jornada) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No se encontró la jornada solicitada.');
  }

  const membresia = integrantes.find(
    (i) =>
      i.grupo_id === jornada.grupo_id &&
      i.usuario_id === sesionActual?.id &&
      i.retirado_en === null,
  );
  if (!membresia) {
    throw new ErrorDominio(
      'ERR_NO_AUTORIZADO',
      'Ya no eres integrante activo de este grupo.',
    );
  }

  if (jornada.cancelada) {
    throw new ErrorDominio(
      'ERR_JORNADA_CANCELADA',
      'Esta jornada fue cancelada y no admite registros.',
    );
  }

  if (jornada.modalidad_asistencia !== 'qr') {
    throw new ErrorDominio(
      'ERR_VALIDACION',
      'Esta jornada usa asistencia manual; pide al responsable que te registre.',
    );
  }

  if (derivarEstadoJornada(jornada) !== 'en_curso') {
    throw new ErrorDominio(
      'ERR_VALIDACION',
      'Solo puedes escanear el código mientras la jornada está en curso.',
    );
  }

  if (codigoSimulado === 'EXPIRADO') {
    throw new ErrorDominio(
      'ERR_QR_INVALIDO',
      'El código QR ha vencido. Pide al responsable que genere uno nuevo.',
    );
  }
  if (codigoSimulado === 'REVOCADO') {
    throw new ErrorDominio(
      'ERR_QR_INVALIDO',
      'Este código QR fue reemplazado por uno más reciente. Escanea el código vigente.',
    );
  }
  if (codigoSimulado === 'INVALIDO') {
    throw new ErrorDominio(
      'ERR_QR_INVALIDO',
      'El código leído no corresponde a esta jornada.',
    );
  }

  if (jornada.gps_habilitado) {
    if (jornada.ref_latitud == null || jornada.ref_longitud == null) {
      throw new ErrorDominio(
        'ERR_VALIDACION',
        'Esta jornada requiere ubicación de referencia antes de registrar por QR.',
      );
    }
    if (!ubicacion || ubicacion.precision_metros > 50) {
      throw new ErrorDominio(
        'ERR_GPS_SIN_PRECISION',
        'No pudimos ubicarte con precisión. Sal a un lugar abierto y vuelve a intentar.',
      );
    }
    const radioPermitido = jornada.ref_radio_metros ?? RADIO_POR_DEFECTO_METROS;
    const distancia = distanciaMetros(
      { latitud: ubicacion.latitud, longitud: ubicacion.longitud },
      { latitud: jornada.ref_latitud, longitud: jornada.ref_longitud },
    );
    if (distancia > radioPermitido) {
      throw new ErrorDominio(
        'ERR_GPS_FUERA_DE_RADIO',
        'Estás lejos del lugar de la jornada. Acércate al punto de encuentro e intenta de nuevo.',
      );
    }
  }

  const ahora = new Date();
  const ahoraISO = aISOConOffset(ahora);
  const horaTexto = horaEnZona(ahora).slice(0, 5);
  const previa = asistencias.find(
    (a) => a.jornada_id === jornadaId && a.participante_id === sesionActual?.id,
  );

  if (!jornada.control_horas) {
    if (previa?.estado === 'presente') {
      return {
        tipo: 'ya_completa',
        horaTexto,
        duracionMinutos: null,
        asistencia: previa,
      };
    }

    const nueva: Asistencia = {
      id: previa?.id ?? `asi-${Date.now()}-${sesionActual.id}`,
      jornada_id: jornadaId,
      participante_id: sesionActual.id,
      estado: 'presente',
      motivo_ausencia: null,
      origen: 'qr',
      hora_entrada: null,
      hora_salida: null,
      duracion_minutos: null,
      minutos_reconocidos: null,
      motivo_ajuste: null,
      estado_validacion: jornada.requiere_validacion ? 'pendiente' : 'aprobado',
      validado_por: null,
      actualizado_por: sesionActual.id,
      actualizado_en: ahoraISO,
    };

    asistencias = previa
      ? asistencias.map((a) => (a.id === previa.id ? nueva : a))
      : [...asistencias, nueva];
    guardarEstadoGrupos({ asistencias });

    return {
      tipo: 'presencia',
      horaTexto,
      duracionMinutos: null,
      asistencia: nueva,
    };
  }

  // Con control de horas
  if (previa?.estado === 'presente' && previa.hora_entrada && previa.hora_salida) {
    return {
      tipo: 'ya_completa',
      horaTexto,
      duracionMinutos: previa.duracion_minutos,
      asistencia: previa,
    };
  }

  if (previa?.estado === 'presente' && previa.hora_entrada && !previa.hora_salida) {
    const entradaMs = new Date(previa.hora_entrada).getTime();
    const diffMin = Math.max(1, Math.floor((ahora.getTime() - entradaMs) / 60000));
    const actualizada: Asistencia = {
      ...previa,
      hora_salida: ahoraISO,
      duracion_minutos: diffMin,
      minutos_reconocidos: diffMin,
      estado_validacion: jornada.requiere_validacion ? 'pendiente' : 'aprobado',
      validado_por: null,
      actualizado_por: sesionActual.id,
      actualizado_en: ahoraISO,
    };

    asistencias = asistencias.map((a) => (a.id === previa.id ? actualizada : a));
    guardarEstadoGrupos({ asistencias });

    return {
      tipo: 'salida',
      horaTexto,
      duracionMinutos: diffMin,
      asistencia: actualizada,
    };
  }

  const entrada: Asistencia = {
    id: previa?.id ?? `asi-${Date.now()}-${sesionActual.id}`,
    jornada_id: jornadaId,
    participante_id: sesionActual.id,
    estado: 'presente',
    motivo_ausencia: null,
    origen: 'qr',
    hora_entrada: ahoraISO,
    hora_salida: null,
    duracion_minutos: null,
    minutos_reconocidos: null,
    motivo_ajuste: null,
    estado_validacion: jornada.requiere_validacion ? 'pendiente' : 'aprobado',
    validado_por: null,
    actualizado_por: sesionActual.id,
    actualizado_en: ahoraISO,
  };

  asistencias = previa
    ? asistencias.map((a) => (a.id === previa.id ? entrada : a))
    : [...asistencias, entrada];
  guardarEstadoGrupos({ asistencias });

  return {
    tipo: 'entrada',
    horaTexto,
    duracionMinutos: null,
    asistencia: entrada,
  };
}
