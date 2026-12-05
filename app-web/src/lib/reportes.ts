import type { DatosPortal } from "@/lib/datos";
import {
  type PeriodoPredefinido,
  fechaEnZona,
  formatearDia,
  obtenerRangoPeriodo,
} from "@/lib/fecha";
import type {
  Asistencia,
  EstadoJornadaDerivado,
  FilaReporteGrupo,
  Grupo,
  Jornada,
} from "@/types/dominio";

export type FiltroPeriodoTipo = PeriodoPredefinido | "personalizado";

export interface FiltroPeriodoValor {
  tipo: FiltroPeriodoTipo;
  desdeDia: string;
  hastaDia: string;
}

export function crearFiltroInicial(
  tipo: PeriodoPredefinido = "mes",
): FiltroPeriodoValor {
  const rango = obtenerRangoPeriodo(tipo);
  return {
    tipo,
    desdeDia: rango.desdeDia ?? "",
    hastaDia: rango.hastaDia ?? "",
  };
}

export function calcularTasaAsistencia(
  presentes: number,
  ausentesSinMotivo: number,
  justificadas: number,
): number | null {
  const total = presentes + ausentesSinMotivo + justificadas;
  if (total === 0) return null;
  return (presentes / total) * 100;
}

export function formatearTasa(tasa: number | null): string {
  if (tasa === null || Number.isNaN(tasa)) return "—";
  return `${tasa.toFixed(1)}%`;
}

export function derivarEstadoJornada(
  jornada: Jornada,
  ahora: Date = new Date(),
): EstadoJornadaDerivado {
  if (jornada.cancelada) return "cancelada";
  const instante = ahora.getTime();
  const inicio = new Date(jornada.inicio_en).getTime();
  const fin = new Date(jornada.fin_en).getTime();
  if (instante < inicio) return "programada";
  if (instante <= fin) return "en_curso";
  return "finalizada";
}

export function jornadaEnRango(
  jornada: Jornada,
  filtro: FiltroPeriodoValor,
): boolean {
  if (filtro.tipo === "todo") return true;
  const dia = fechaEnZona(jornada.inicio_en);
  if (filtro.desdeDia && dia < filtro.desdeDia) return false;
  if (filtro.hastaDia && dia > filtro.hastaDia) return false;
  return true;
}

export function obtenerGrupoPorId(datos: DatosPortal, grupoId: string): Grupo | null {
  return datos.grupos.find((g) => g.id === grupoId) ?? null;
}

export function obtenerNombreUsuario(datos: DatosPortal, usuarioId: string): string {
  return datos.usuarios.find((u) => u.id === usuarioId)?.nombre ?? "Integrante";
}

export interface ResumenDashboardGrupo {
  grupo: Grupo;
  totalPresentes: number;
  totalAusentesSinMotivo: number;
  totalJustificadas: number;
  totalAusencias: number;
  tasaAsistencia: number | null;
  jornadasContabilizadas: number;
  jornadasCanceladas: number;
  minutosRegistrados: number;
  minutosReconocidos: number;
  mostrarHoras: boolean;
  tendenciaPorJornada: Array<{
    jornadaId: string;
    titulo: string;
    fechaCorta: string;
    presentes: number;
    ausencias: number;
    tasa: number;
  }>;
}

export function obtenerResumenDashboard(
  datos: DatosPortal,
  grupoId: string,
  filtro: FiltroPeriodoValor,
): ResumenDashboardGrupo | null {
  const grupo = obtenerGrupoPorId(datos, grupoId);
  if (!grupo) return null;

  const jornadasEnRango = datos.jornadas.filter(
    (j) => j.grupo_id === grupoId && jornadaEnRango(j, filtro),
  );

  const jornadasActivas = jornadasEnRango
    .filter((j) => !j.cancelada)
    .sort((a, b) => a.inicio_en.localeCompare(b.inicio_en));

  const jornadasCanceladas = jornadasEnRango.filter((j) => j.cancelada).length;

  let totalPresentes = 0;
  let totalAusentesSinMotivo = 0;
  let totalJustificadas = 0;
  let minutosRegistrados = 0;
  let minutosReconocidos = 0;

  const tendenciaPorJornada = jornadasActivas.map((jornada) => {
    const registros = datos.asistencias.filter(
      (a) => a.jornada_id === jornada.id,
    );
    let presentes = 0;
    let ausentes = 0;
    let justificadas = 0;

    for (const reg of registros) {
      if (reg.estado === "presente") {
        presentes += 1;
        minutosRegistrados += reg.duracion_minutos ?? 0;
        // Igual que el reporte del grupo: solo cuenta el tiempo ya aprobado.
        if (reg.estado_validacion === "aprobado") {
          minutosReconocidos += reg.minutos_reconocidos ?? 0;
        }
      } else if (reg.estado === "ausente") {
        ausentes += 1;
      } else {
        justificadas += 1;
      }
    }

    totalPresentes += presentes;
    totalAusentesSinMotivo += ausentes;
    totalJustificadas += justificadas;

    const ausencias = ausentes + justificadas;
    const tasa = calcularTasaAsistencia(presentes, ausentes, justificadas) ?? 0;

    return {
      jornadaId: jornada.id,
      titulo: jornada.titulo,
      fechaCorta: formatearDia(fechaEnZona(jornada.inicio_en), {
        day: "2-digit",
        month: "short",
      }),
      presentes,
      ausencias,
      tasa: Number(tasa.toFixed(1)),
    };
  });

  const mostrarHoras =
    grupo.control_horas || minutosRegistrados > 0 || minutosReconocidos > 0;

  return {
    grupo,
    totalPresentes,
    totalAusentesSinMotivo,
    totalJustificadas,
    totalAusencias: totalAusentesSinMotivo + totalJustificadas,
    tasaAsistencia: calcularTasaAsistencia(
      totalPresentes,
      totalAusentesSinMotivo,
      totalJustificadas,
    ),
    jornadasContabilizadas: jornadasActivas.length,
    jornadasCanceladas,
    minutosRegistrados,
    minutosReconocidos,
    mostrarHoras,
    tendenciaPorJornada,
  };
}

/** Fila que devuelve el RPC `obtener_reporte_grupo`. */
export interface FilaReporteRpc {
  usuario_id: string;
  nombre: string;
  presentes: number;
  ausentes_sin_motivo: number;
  justificadas: number;
  ausencias_total: number;
  tasa_asistencia: number | null;
  minutos_registrados: number;
  minutos_reconocidos: number;
  minutos_pendientes: number;
}

/**
 * Completa las filas del RPC con los motivos de cada persona (titulo de la
 * jornada incluido), leidos de las asistencias que RLS ya autorizo.
 */
export function construirReporteGrupo(
  datos: DatosPortal,
  grupoId: string,
  filtro: FiltroPeriodoValor,
  filasRpc: FilaReporteRpc[],
): { filas: FilaReporteGrupo[]; mostrarHoras: boolean } {
  const grupo = obtenerGrupoPorId(datos, grupoId);
  const jornadas = new Map(
    datos.jornadas
      .filter((j) => j.grupo_id === grupoId && !j.cancelada && jornadaEnRango(j, filtro))
      .map((j) => [j.id, j]),
  );
  const activos = new Set(
    datos.integrantes
      .filter((i) => i.grupo_id === grupoId && i.retirado_en === null)
      .map((i) => i.usuario_id),
  );

  let mostrarHoras = Boolean(grupo?.control_horas);
  const filas = filasRpc
    // Sin registros ni jornadas en el periodo no hay nada que reportar.
    .filter((f) => jornadas.size > 0 || f.presentes + f.ausencias_total > 0)
    .map((f): FilaReporteGrupo => {
      const motivos: FilaReporteGrupo["motivos_justificadas"] = [];
      const ajustes: FilaReporteGrupo["ajustes_horas"] = [];
      for (const a of datos.asistencias) {
        const jornada = a.participante_id === f.usuario_id ? jornadas.get(a.jornada_id) : undefined;
        if (!jornada) continue;
        const fecha = fechaEnZona(jornada.inicio_en);
        if (a.estado === "justificada" && a.motivo_ausencia) {
          motivos.push({ fecha, jornada_titulo: jornada.titulo, motivo: a.motivo_ausencia });
        }
        const dur = a.duracion_minutos ?? 0;
        const rec = a.minutos_reconocidos ?? dur;
        if (a.estado === "presente" && a.motivo_ajuste && rec < dur) {
          ajustes.push({
            fecha,
            jornada_titulo: jornada.titulo,
            duracion_minutos: dur,
            minutos_reconocidos: rec,
            motivo_ajuste: a.motivo_ajuste,
          });
        }
      }
      if (f.minutos_registrados > 0 || f.minutos_reconocidos > 0) mostrarHoras = true;
      return {
        usuario_id: f.usuario_id,
        nombre: f.nombre,
        presentes: f.presentes,
        ausentes_sin_motivo: f.ausentes_sin_motivo,
        justificadas: f.justificadas,
        ausencias_total: f.ausencias_total,
        // Misma formula que el RPC, con un decimal.
        tasa_asistencia: calcularTasaAsistencia(f.presentes, f.ausentes_sin_motivo, f.justificadas),
        minutos_registrados: f.minutos_registrados,
        minutos_reconocidos: f.minutos_reconocidos,
        motivos_justificadas: motivos.sort((a, b) => b.fecha.localeCompare(a.fecha)),
        ajustes_horas: ajustes.sort((a, b) => b.fecha.localeCompare(a.fecha)),
        activo_en_grupo: activos.has(f.usuario_id),
      };
    });

  return { filas, mostrarHoras };
}

export interface JornadaConResumen {
  jornada: Jornada;
  estadoDerivado: EstadoJornadaDerivado;
  presentes: number;
  ausentes: number;
  justificadas: number;
  totalRegistros: number;
  minutosReconocidos: number;
}

export function obtenerJornadasGrupo(datos: DatosPortal, grupoId: string): JornadaConResumen[] {
  return datos.jornadas.filter((j) => j.grupo_id === grupoId)
    .sort((a, b) => b.inicio_en.localeCompare(a.inicio_en))
    .map((jornada) => {
      const regs = datos.asistencias.filter(
        (a) => a.jornada_id === jornada.id,
      );
      const presentes = regs.filter((r) => r.estado === "presente").length;
      const ausentes = regs.filter((r) => r.estado === "ausente").length;
      const justificadas = regs.filter((r) => r.estado === "justificada").length;
      const minutosReconocidos = regs.reduce(
        (acc, r) => acc + (r.minutos_reconocidos ?? 0),
        0,
      );

      return {
        jornada,
        estadoDerivado: derivarEstadoJornada(jornada),
        presentes,
        ausentes,
        justificadas,
        totalRegistros: regs.length,
        minutosReconocidos,
      };
    });
}

export function obtenerDetalleJornada(datos: DatosPortal, jornadaId: string): {
  jornada: Jornada;
  grupo: Grupo;
  estadoDerivado: EstadoJornadaDerivado;
  asistencias: Array<Asistencia & { participante_nombre: string }>;
} | null {
  const jornada = datos.jornadas.find((j) => j.id === jornadaId);
  if (!jornada) return null;
  const grupo = obtenerGrupoPorId(datos, jornada.grupo_id);
  if (!grupo) return null;

  const asistencias = datos.asistencias.filter(
    (a) => a.jornada_id === jornada.id,
  )
    .map((a) => ({
      ...a,
      participante_nombre: obtenerNombreUsuario(datos, a.participante_id),
    }))
    .sort((a, b) =>
      a.participante_nombre.localeCompare(b.participante_nombre, "es"),
    );

  return {
    jornada,
    grupo,
    estadoDerivado: derivarEstadoJornada(jornada),
    asistencias,
  };
}

export interface GrupoPersonalItem {
  grupo: Grupo;
  esAnterior: boolean;
}

/** Grupos actuales y anteriores de la cuenta, incluidos los que solo conoce por su historial. */
export function obtenerGruposPersonales(datos: DatosPortal): GrupoPersonalItem[] {
  const anterior = new Map<string, boolean>();
  for (const i of datos.integrantes) {
    if (i.usuario_id !== datos.usuarioId) continue;
    // Una membresia activa gana sobre una anterior del mismo grupo.
    anterior.set(i.grupo_id, (anterior.get(i.grupo_id) ?? true) && i.retirado_en !== null);
  }
  for (const a of datos.asistencias) {
    if (a.participante_id !== datos.usuarioId) continue;
    const jornada = datos.jornadas.find((j) => j.id === a.jornada_id);
    if (jornada && !anterior.has(jornada.grupo_id)) anterior.set(jornada.grupo_id, true);
  }
  const items: GrupoPersonalItem[] = [];
  for (const [grupoId, esAnterior] of anterior) {
    const grupo = obtenerGrupoPorId(datos, grupoId);
    if (grupo) items.push({ grupo, esAnterior });
  }
  return items.sort((a, b) => a.grupo.nombre.localeCompare(b.grupo.nombre, "es"));
}

export interface RegistroPersonalItem {
  asistencia: Asistencia;
  jornada: Jornada;
  grupo: Grupo;
  esGrupoAnterior: boolean;
}

export function obtenerMiReportePersonal(
  datos: DatosPortal,
  grupoFiltroId: string,
  filtro: FiltroPeriodoValor,
): {
  registros: RegistroPersonalItem[];
  presentes: number;
  ausentesSinMotivo: number;
  justificadas: number;
  tasa: number | null;
  duracionRegistrada: number;
  tiempoReconocido: number;
  tiempoPendiente: number;
  mostrarHoras: boolean;
} {
  const usuarioId = datos.usuarioId;
  const membresias = new Map(
    obtenerGruposPersonales(datos).map((g) => [g.grupo.id, g.esAnterior]),
  );

  const registros: RegistroPersonalItem[] = [];

  for (const asi of datos.asistencias) {
    if (asi.participante_id !== usuarioId) continue;
    const jornada = datos.jornadas.find((j) => j.id === asi.jornada_id);
    if (!jornada) continue;
    if (grupoFiltroId !== "todos" && jornada.grupo_id !== grupoFiltroId) {
      continue;
    }
    if (!jornadaEnRango(jornada, filtro)) continue;
    const grupo = obtenerGrupoPorId(datos, jornada.grupo_id);
    if (!grupo) continue;

    registros.push({
      asistencia: asi,
      jornada,
      grupo,
      esGrupoAnterior: membresias.get(grupo.id) ?? false,
    });
  }

  registros.sort((a, b) =>
    b.jornada.inicio_en.localeCompare(a.jornada.inicio_en),
  );

  let presentes = 0;
  let ausentesSinMotivo = 0;
  let justificadas = 0;
  let duracionRegistrada = 0;
  let tiempoReconocido = 0;
  let tiempoPendiente = 0;
  let mostrarHoras = false;

  for (const item of registros) {
    if (item.jornada.cancelada) continue;
    if (item.jornada.control_horas) mostrarHoras = true;

    const { asistencia } = item;
    if (asistencia.estado === "presente") {
      presentes += 1;
      const dur = asistencia.duracion_minutos ?? 0;
      const rec = asistencia.minutos_reconocidos ?? 0;
      duracionRegistrada += dur;
      if (asistencia.estado_validacion === "pendiente") {
        tiempoPendiente += rec;
      } else {
        tiempoReconocido += rec;
      }
      if (dur > 0 || rec > 0) mostrarHoras = true;
    } else if (asistencia.estado === "ausente") {
      ausentesSinMotivo += 1;
    } else {
      justificadas += 1;
    }
  }

  return {
    registros,
    presentes,
    ausentesSinMotivo,
    justificadas,
    tasa: calcularTasaAsistencia(presentes, ausentesSinMotivo, justificadas),
    duracionRegistrada,
    tiempoReconocido,
    tiempoPendiente,
    mostrarHoras,
  };
}
