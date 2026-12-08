import { aErrorDominio } from '@/lib/errores';
import { obtenerGrupoConRol, type GrupoConRol } from '@/lib/servicios/grupos';
import { aJornada, aRol, COLUMNAS_JORNADA, type FilaJornada } from '@/lib/servicios/mapeos';
import { supabase } from '@/lib/supabase';
import type { Asistencia, IntegranteConUsuario, Jornada } from '@/types/dominio';

export interface DatosGrupo extends GrupoConRol {
  integrantes: IntegranteConUsuario[];
  jornadas: Jornada[];
  asistencias: Asistencia[];
  /** Quien tiene foto vigente en cada jornada, para saber a quien le falta la obligatoria. */
  fotos: { jornada_id: string; autor_id: string }[];
}

/**
 * Todo lo que muestran las pantallas de un grupo (HU02, HU06). La RLS limita
 * las filas: un participante solo recibe sus propias asistencias.
 */
export async function obtenerDatosDeGrupo(grupoId: string): Promise<DatosGrupo | null> {
  // Las lecturas son independientes y siguen sujetas a RLS. Se espera tambien
  // la comprobacion del grupo antes de entregar cualquier dato a la pantalla.
  const [base, integrantes, jornadas, asistencias, fotos] = await Promise.all([
    obtenerGrupoConRol(grupoId),
    supabase
      .from('integrantes_grupo')
      .select(
        'id, grupo_id, usuario_id, rol, unido_en, retirado_en, usuario:usuarios(id, nombre, correo, creado_en)',
      )
      .eq('grupo_id', grupoId),
    supabase.from('jornadas').select(COLUMNAS_JORNADA).eq('grupo_id', grupoId).order('inicio_en'),
    supabase.from('asistencias').select('*, jornadas!inner(grupo_id)').eq('jornadas.grupo_id', grupoId),
    supabase
      .from('fotos_jornada')
      .select('jornada_id, autor_id, jornadas!inner(grupo_id)')
      .eq('jornadas.grupo_id', grupoId)
      .is('retirada_en', null),
  ]);
  if (!base) return null;
  if (integrantes.error) throw aErrorDominio(integrantes.error);
  if (jornadas.error) throw aErrorDominio(jornadas.error);
  if (asistencias.error) throw aErrorDominio(asistencias.error);
  if (fotos.error) throw aErrorDominio(fotos.error);

  return {
    ...base,
    integrantes: (integrantes.data as any[]).flatMap(({ usuario, rol, ...fila }) =>
      usuario ? [{ ...fila, rol: aRol(String(rol)), usuario }] : [],
    ) as IntegranteConUsuario[],
    jornadas: ((jornadas.data ?? []) as unknown as FilaJornada[]).map(aJornada),
    // Las columnas con `CHECK` llegan como `string`; la base garantiza sus valores.
    asistencias: (asistencias.data ?? []).map(({ jornadas: _jornada, ...fila }) => fila as unknown as Asistencia),
    fotos: (fotos.data ?? []).map((fila: any) => ({ jornada_id: fila.jornada_id, autor_id: fila.autor_id })),
  };
}
