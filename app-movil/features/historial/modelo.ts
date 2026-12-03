import type { DatosHistorial } from '@/lib/servicios/historial';
import type { Grupo, RegistroHistorial, ResumenMiHistorial } from '@/types/dominio';

/** Reglas de Mi historial (HU14). Funciones puras sobre mis datos. */

/** Grupos donde soy responsable activo: no forman parte de mi participacion. */
function gruposQueAdministro(datos: DatosHistorial): Set<string> {
  return new Set(
    datos.membresias.filter((m) => m.rol === 'responsable' && m.retirado_en === null).map((m) => m.grupo_id),
  );
}

function gruposActivos(datos: DatosHistorial): Set<string> {
  return new Set(datos.membresias.filter((m) => m.retirado_en === null).map((m) => m.grupo_id));
}

export function gruposDeHistorial(datos: DatosHistorial): { grupo: Grupo; retirado: boolean }[] {
  const administrados = gruposQueAdministro(datos);
  const activos = gruposActivos(datos);
  return datos.grupos
    .filter((grupo) => !administrados.has(grupo.id))
    .map((grupo) => ({ grupo, retirado: !activos.has(grupo.id) }));
}

export function resumirHistorial(datos: DatosHistorial, grupoId?: string): ResumenMiHistorial {
  const porId = new Map(gruposDeHistorial(datos).map((g) => [g.grupo.id, g]));
  const jornadas = new Map(datos.jornadas.map((j) => [j.id, j]));

  const registros: RegistroHistorial[] = datos.asistencias
    .flatMap((asistencia) => {
      const jornada = jornadas.get(asistencia.jornada_id);
      const entrada = jornada ? porId.get(jornada.grupo_id) : undefined;
      if (!jornada || !entrada || (grupoId && jornada.grupo_id !== grupoId)) return [];
      return [{ asistencia, jornada, grupo: entrada.grupo, retiradoDelGrupo: entrada.retirado }];
    })
    .sort((a, b) => b.jornada.inicio_en.localeCompare(a.jornada.inicio_en));

  // Las canceladas se listan pero no cuentan (HU05 CA04).
  const cuentan = registros.filter((r) => !r.jornada.cancelada);
  const con = (estado: string) => cuentan.filter((r) => r.asistencia.estado === estado);
  const presentes = con('presente').map((r) => r.asistencia);
  const justificadas = con('justificada').length;
  const ausentes = con('ausente').length;
  const total = presentes.length + justificadas + ausentes;
  const sumar = (lista: typeof presentes) =>
    lista.reduce((suma, a) => suma + (a.minutos_reconocidos ?? a.duracion_minutos ?? 0), 0);

  return {
    registros,
    presentes: presentes.length,
    justificadas,
    ausentes,
    tasaAsistencia: total > 0 ? Math.round((presentes.length / total) * 100) : null,
    aplicaControlHoras:
      cuentan.some((r) => r.jornada.control_horas) ||
      Boolean(grupoId && porId.get(grupoId)?.grupo.control_horas),
    minutosRegistrados: presentes.reduce((suma, a) => suma + (a.duracion_minutos ?? 0), 0),
    minutosReconocidos: sumar(presentes.filter((a) => a.estado_validacion !== 'pendiente')),
    minutosPendientes: sumar(presentes.filter((a) => a.estado_validacion === 'pendiente')),
  };
}
