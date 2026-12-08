import { aErrorDominio } from '@/lib/errores';
import { usuarioActualId } from '@/lib/servicios/cuenta';
import { aGrupo, aJornada, aRol, COLUMNAS_GRUPO, COLUMNAS_JORNADA, type FilaGrupo, type FilaJornada } from '@/lib/servicios/mapeos';
import { supabase } from '@/lib/supabase';
import type { Asistencia, Grupo, IntegranteGrupo, Jornada } from '@/types/dominio';

export interface DatosHistorial {
  membresias: IntegranteGrupo[];
  grupos: Grupo[];
  jornadas: Jornada[];
  asistencias: Asistencia[];
}

/** Mis registros (HU14), incluidos los de grupos de los que ya sali (la RLS lo permite). */
export async function obtenerDatosHistorial(): Promise<DatosHistorial> {
  const usuarioId = await usuarioActualId();
  const [membresias, asistencias] = await Promise.all([
    supabase
      .from('integrantes_grupo')
      .select(`id, grupo_id, usuario_id, rol, unido_en, retirado_en, grupo:grupos(${COLUMNAS_GRUPO})`)
      .eq('usuario_id', usuarioId),
    supabase
      .from('asistencias')
      .select(`*, jornada:jornadas!inner(${COLUMNAS_JORNADA}, grupo:grupos!inner(${COLUMNAS_GRUPO}))`)
      .eq('participante_id', usuarioId),
  ]);
  if (membresias.error) throw aErrorDominio(membresias.error);
  if (asistencias.error) throw aErrorDominio(asistencias.error);

  const grupos = new Map<string, Grupo>();
  // Incluye mis grupos sin registros todavia (la RLS puede ocultar los que deje).
  for (const fila of (membresias.data ?? []) as any[]) {
    const grupo = fila.grupo as FilaGrupo | null;
    if (grupo) grupos.set(grupo.id, aGrupo(grupo));
  }
  const jornadas: Jornada[] = [];
  const registros = ((asistencias.data ?? []) as any[]).map((fila) => {
    const jornada = fila.jornada as any;
    const { grupo, ...filaJornada } = jornada;
    grupos.set(grupo.id, aGrupo(grupo as FilaGrupo));
    jornadas.push(aJornada(filaJornada as FilaJornada));
    const { jornada: _jornada, ...asistencia } = fila;
    return asistencia as Asistencia;
  });

  return {
    membresias: ((membresias.data ?? []) as any[]).map(({ grupo: _grupo, ...m }) => ({ ...m, rol: aRol(String(m.rol)) } as IntegranteGrupo)),
    grupos: [...grupos.values()],
    jornadas,
    asistencias: registros,
  };
}
