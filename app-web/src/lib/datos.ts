import { obtenerSupabase } from "@/lib/supabase/client";
import type {
  Asistencia,
  Grupo,
  IntegranteGrupo,
  Jornada,
  Usuario,
} from "@/types/dominio";

/**
 * Todo lo que la cuenta puede leer segun RLS. Un responsable recibe las
 * jornadas y asistencias de sus grupos; un participante, solo las suyas.
 */
export interface DatosPortal {
  usuarioId: string;
  usuarios: Pick<Usuario, "id" | "nombre">[];
  grupos: Grupo[];
  integrantes: IntegranteGrupo[];
  jornadas: Jornada[];
  asistencias: Asistencia[];
}

const COLUMNAS_GRUPO =
  "id, nombre, descripcion, modalidad_asistencia, control_horas, gps_habilitado, modo_fotos, requiere_validacion, notificaciones_habilitadas, creado_por, creado_en";
const COLUMNAS_JORNADA =
  "id, grupo_id, titulo, descripcion, inicio_en, fin_en, cancelada, modalidad_asistencia, control_horas, gps_habilitado, modo_fotos, requiere_validacion, notificaciones_habilitadas, creado_por, creado_en";
const COLUMNAS_ASISTENCIA =
  "id, jornada_id, participante_id, estado, motivo_ausencia, origen, hora_entrada, hora_salida, duracion_minutos, minutos_reconocidos, motivo_ajuste, estado_validacion, validado_por, actualizado_por, actualizado_en";

/** Lee las cinco tablas en paralelo. No pide correos: no se muestran ni exportan. */
export async function cargarDatosPortal(usuarioId: string): Promise<DatosPortal> {
  const supabase = obtenerSupabase();
  const [usuarios, grupos, integrantes, jornadas, asistencias] = await Promise.all([
    supabase.from("usuarios").select("id, nombre"),
    supabase.from("grupos").select(COLUMNAS_GRUPO),
    supabase
      .from("integrantes_grupo")
      .select("id, grupo_id, usuario_id, rol, unido_en, retirado_en"),
    supabase.from("jornadas").select(COLUMNAS_JORNADA),
    supabase.from("asistencias").select(COLUMNAS_ASISTENCIA),
  ]);

  for (const resultado of [usuarios, grupos, integrantes, jornadas, asistencias]) {
    if (resultado.error) throw resultado.error;
  }

  return {
    usuarioId,
    usuarios: usuarios.data ?? [],
    grupos: (grupos.data ?? []) as Grupo[],
    integrantes: (integrantes.data ?? []) as IntegranteGrupo[],
    jornadas: (jornadas.data ?? []) as Jornada[],
    asistencias: (asistencias.data ?? []) as Asistencia[],
  };
}
