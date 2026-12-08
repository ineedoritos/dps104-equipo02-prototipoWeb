import dayjs from 'dayjs';

import { aErrorDominio } from '@/lib/errores';
import { derivarEstadoJornada } from '@/lib/estadoJornada';
import { usuarioActualId } from '@/lib/servicios/cuenta';
import { aGrupo, aJornada, aRol, COLUMNAS_GRUPO, COLUMNAS_JORNADA, type FilaGrupo, type FilaJornada } from '@/lib/servicios/mapeos';
import { supabase } from '@/lib/supabase';
import { ErrorDominio, type Grupo, type Jornada, type ResumenGrupoUsuario, type RolGrupo } from '@/types/dominio';

/**
 * Grupos (HU02). La RLS decide que filas se ven: aqui solo se filtra por la
 * persona que inicio sesion y se arma el resumen de la pantalla.
 */

export interface MisGrupos {
  grupos: ResumenGrupoUsuario[];
  /** Jornadas en curso de mis grupos, para la seccion "Jornada en curso". */
  enCurso: { jornada: Jornada; grupo: Grupo }[];
}

/**
 * Mis grupos (02) en **una sola consulta**: membresias activas con su grupo,
 * los integrantes activos (para el conteo) y las jornadas que aun no terminan.
 */
export async function obtenerMisGrupos(): Promise<MisGrupos> {
  const usuarioId = await usuarioActualId();
  const { data, error } = await supabase
    .from('integrantes_grupo')
    .select(
      `rol, grupo:grupos!inner(${COLUMNAS_GRUPO}, integrantes:integrantes_grupo(id), jornadas(${COLUMNAS_JORNADA}))`,
    )
    .eq('usuario_id', usuarioId)
    .is('retirado_en', null)
    .is('grupo.integrantes.retirado_en', null)
    .eq('grupo.jornadas.cancelada', false)
    .gte('grupo.jornadas.fin_en', dayjs().toISOString());
  if (error) throw aErrorDominio(error);

  const ahora = dayjs();
  const grupos: ResumenGrupoUsuario[] = [];
  const enCurso: MisGrupos['enCurso'] = [];

  for (const fila of (data ?? []) as any[]) {
    const { integrantes, jornadas: filasJornada, ...filaGrupo } = fila.grupo as any;
    const grupo = aGrupo(filaGrupo as FilaGrupo);
    const jornadas = ((filasJornada ?? []) as FilaJornada[]).map(aJornada).sort((a, b) => a.inicio_en.localeCompare(b.inicio_en));
    const activas = jornadas.filter((j) => derivarEstadoJornada(j, ahora) === 'en_curso');
    const proxima = jornadas.find((j) => derivarEstadoJornada(j, ahora) === 'programada');

    activas.forEach((jornada) => enCurso.push({ jornada, grupo }));
    grupos.push({
      grupo,
      rol: aRol(String(fila.rol)),
      totalIntegrantes: (integrantes ?? []).length,
      tieneJornadaEnCurso: activas.length > 0,
      proximaJornadaTitulo: activas[0]?.titulo ?? proxima?.titulo ?? null,
    });
  }

  grupos.sort((a, b) => a.grupo.nombre.localeCompare(b.grupo.nombre, 'es'));
  return { grupos, enCurso };
}

export interface GrupoConRol {
  grupo: Grupo;
  /** `null` si la persona ya no es integrante activa (solo ve su historial). */
  rol: RolGrupo | null;
}

/** Grupo de la ruta y el rol de la sesion en el. `null` si la RLS no lo deja ver. */
export async function obtenerGrupoConRol(grupoId: string): Promise<GrupoConRol | null> {
  const usuarioId = await usuarioActualId();
  const [grupo, membresia] = await Promise.all([
    supabase.from('grupos').select(COLUMNAS_GRUPO).eq('id', grupoId).maybeSingle(),
    supabase
      .from('integrantes_grupo')
      .select('rol')
      .eq('grupo_id', grupoId)
      .eq('usuario_id', usuarioId)
      .is('retirado_en', null)
      .maybeSingle(),
  ]);
  if (grupo.error) throw aErrorDominio(grupo.error);
  if (membresia.error) throw aErrorDominio(membresia.error);
  if (!grupo.data) return null;
  return { grupo: aGrupo(grupo.data as unknown as FilaGrupo), rol: membresia.data ? aRol(String((membresia.data as any).rol)) : null };
}

/** Crear grupo (03). El trigger `agregar_creador_como_responsable` agrega la membresia. */
export async function crearGrupo(datos: { id: string; nombre: string; descripcion?: string }): Promise<Grupo> {
  const usuarioId = await usuarioActualId();
  const descripcion = datos.descripcion?.trim();
  const { data, error } = await supabase
    .from('grupos')
    .insert({ id: datos.id, nombre: datos.nombre.trim(), descripcion: descripcion || null, creado_por: usuarioId })
    .select(COLUMNAS_GRUPO)
    .single();
  if (!error) return aGrupo(data as unknown as FilaGrupo);

  // Pudo crearse y perderse la respuesta (mala se��al o reintento).
  const previo = await supabase.from('grupos').select(COLUMNAS_GRUPO).eq('id', datos.id).maybeSingle();
  if (previo.data) return aGrupo(previo.data as unknown as FilaGrupo);
  throw aErrorDominio(error);
}

export type ConfiguracionGrupo = Pick<
  Grupo,
  | 'modalidad_asistencia'
  | 'control_horas'
  | 'gps_habilitado'
  | 'radio_metros'
  | 'modo_fotos'
  | 'requiere_validacion'
  | 'notificaciones_habilitadas'
>;

/** Configuracion (05, HU04): solo responsables; aplica a jornadas nuevas. */
export async function actualizarConfiguracionGrupo(
  grupoId: string,
  cambios: Partial<ConfiguracionGrupo>,
): Promise<Grupo> {
  const { data, error } = await (supabase.from('grupos') as any)
    .update(cambios)
    .eq('id', grupoId)
    .select(COLUMNAS_GRUPO)
    .maybeSingle();
  if (error) throw aErrorDominio(error);
  if (!data) throw new ErrorDominio('ERR_NO_AUTORIZADO', 'Solo un responsable puede cambiar la configuracion.');
  return aGrupo(data as unknown as FilaGrupo);
}

/** Suspendida hasta contar con borrado recuperable de datos y archivos. */
export async function eliminarGrupo(grupoId: string): Promise<void> {
  void grupoId;
  throw new Error('Eliminar grupos no esta disponible por ahora. No se ha borrado ningun dato.');
}
