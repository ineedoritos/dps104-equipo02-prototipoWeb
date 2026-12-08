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
 * llegan como `string`; aqui se estrechan a las uniones de dominio.
 * La forma se define aqui para no depender de tipos generados que pueden
 * ir detras de una migracion nueva (por ejemplo radio_metros).
 */

/** Columnas de `grupos` que usa la app. Reutilizalo en `select()` y embebidos. */
export const COLUMNAS_GRUPO: string =
  'id, nombre, descripcion, modalidad_asistencia, control_horas, gps_habilitado, radio_metros, modo_fotos, requiere_validacion, notificaciones_habilitadas, creado_por, creado_en';

export const COLUMNAS_JORNADA: string =
  'id, grupo_id, titulo, descripcion, inicio_en, fin_en, cancelada, modalidad_asistencia, control_horas, gps_habilitado, radio_metros, modo_fotos, requiere_validacion, notificaciones_habilitadas, ref_latitud, ref_longitud, ref_ubicacion_en, ref_precision_metros, ref_origen, ref_direccion, creado_por, creado_en';

export type FilaGrupo = Omit<Grupo, 'modalidad_asistencia' | 'modo_fotos'> & {
  modalidad_asistencia: string;
  modo_fotos: string;
  radio_metros?: number | null;
};

export type FilaJornada = Omit<Jornada, 'modalidad_asistencia' | 'modo_fotos' | 'ref_origen'> & {
  modalidad_asistencia: string;
  modo_fotos: string;
  ref_origen: string | null;
  radio_metros?: number | null;
};

const RADIO_PREDETERMINADO_METROS = 100;

function normalizarRadio(valor: unknown): number {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : RADIO_PREDETERMINADO_METROS;
}

export function aGrupo(fila: FilaGrupo): Grupo {
  return {
    ...fila,
    modalidad_asistencia: fila.modalidad_asistencia as ModalidadAsistencia,
    modo_fotos: fila.modo_fotos as ModoFotos,
    radio_metros: normalizarRadio((fila as { radio_metros?: unknown }).radio_metros),
  };
}

export function aJornada(fila: FilaJornada): Jornada {
  return {
    ...fila,
    modalidad_asistencia: fila.modalidad_asistencia as ModalidadAsistencia,
    modo_fotos: fila.modo_fotos as ModoFotos,
    ref_origen: (fila.ref_origen as OrigenUbicacion | null) ?? null,
    radio_metros: normalizarRadio((fila as { radio_metros?: unknown }).radio_metros),
  };
}

export function aRol(rol: string): RolGrupo {
  return rol as RolGrupo;
}
