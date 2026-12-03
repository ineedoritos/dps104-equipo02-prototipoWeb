import type { Tables } from '@/types/supabase';
import type {
  Grupo,
  Jornada,
  ModalidadAsistencia,
  ModoFotos,
  OrigenUbicacion,
  RolGrupo,
} from '@/types/dominio';

/**
 * Filas de Supabase a tipos de dominio. Las columnas `text` con `CHECK`
 * llegan como `string` en `types/supabase.ts`; aqui se estrechan a las
 * uniones de `types/dominio.ts`. El `CHECK` de la base garantiza el valor.
 * Las pantallas nunca ven `Tables<...>`: solo estos tipos (ADR-007).
 */

/** Columnas de `grupos` que usa la app. Reutilizalo en `select()` y embebidos. */
export const COLUMNAS_GRUPO =
  'id, nombre, descripcion, modalidad_asistencia, control_horas, gps_habilitado, modo_fotos, requiere_validacion, notificaciones_habilitadas, creado_por, creado_en' as const;

export const COLUMNAS_JORNADA =
  'id, grupo_id, titulo, descripcion, inicio_en, fin_en, cancelada, modalidad_asistencia, control_horas, gps_habilitado, modo_fotos, requiere_validacion, notificaciones_habilitadas, ref_latitud, ref_longitud, ref_ubicacion_en, ref_precision_metros, ref_origen, ref_direccion, creado_por, creado_en' as const;

type FilaGrupo = Pick<Tables<'grupos'>, keyof Grupo>;
type FilaJornada = Pick<Tables<'jornadas'>, keyof Jornada>;

export function aGrupo(fila: FilaGrupo): Grupo {
  return {
    ...fila,
    modalidad_asistencia: fila.modalidad_asistencia as ModalidadAsistencia,
    modo_fotos: fila.modo_fotos as ModoFotos,
  };
}

export function aJornada(fila: FilaJornada): Jornada {
  return {
    ...fila,
    modalidad_asistencia: fila.modalidad_asistencia as ModalidadAsistencia,
    modo_fotos: fila.modo_fotos as ModoFotos,
    ref_origen: fila.ref_origen as OrigenUbicacion | null,
  };
}

export function aRol(rol: string): RolGrupo {
  return rol as RolGrupo;
}
