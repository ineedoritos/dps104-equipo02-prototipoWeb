import { aErrorDominio } from '@/lib/errores';
import { obtenerGrupoConRol, type GrupoConRol } from '@/lib/servicios/grupos';
import { aJornada, aRol, COLUMNAS_JORNADA } from '@/lib/servicios/mapeos';
import { supabase } from '@/lib/supabase';
import type { Asistencia, IntegranteConUsuario, Jornada } from '@/types/dominio';

export interface DatosGrupo extends GrupoConRol {
  integrantes: IntegranteConUsuario[];
  jornadas: Jornada[];
  asistencias: Asistencia[];
}

/**
 * Todo lo que muestran las pantallas de un grupo (HU02, HU06). La RLS limita
 * las filas: un participante solo recibe sus propias asistencias.
 */
export async function obtenerDatosDeGrupo(grupoId: string): Promise<DatosGrupo | null> {
  const base = await obtenerGrupoConRol(grupoId);
  if (!base) return null;

  const [integrantes, jornadas, asistencias] = await Promise.all([
    supabase
      .from('integrantes_grupo')
      .select(
        'id, grupo_id, usuario_id, rol, unido_en, retirado_en, usuario:usuarios(id, nombre, correo, creado_en)',
      )
      .eq('grupo_id', grupoId),
    supabase.from('jornadas').select(COLUMNAS_JORNADA).eq('grupo_id', grupoId).order('inicio_en'),
    supabase.from('asistencias').select('*, jornadas!inner(grupo_id)').eq('jornadas.grupo_id', grupoId),
  ]);
  if (integrantes.error) throw aErrorDominio(integrantes.error);
  if (jornadas.error) throw aErrorDominio(jornadas.error);
  if (asistencias.error) throw aErrorDominio(asistencias.error);

  return {
    ...base,
    integrantes: integrantes.data.flatMap(({ usuario, rol, ...fila }) =>
      usuario ? [{ ...fila, rol: aRol(rol), usuario }] : [],
    ),
    jornadas: jornadas.data.map(aJornada),
    // Las columnas con `CHECK` llegan como `string`; la base garantiza sus valores.
    asistencias: asistencias.data.map(({ jornadas: _jornada, ...fila }) => fila as Asistencia),
  };
}
