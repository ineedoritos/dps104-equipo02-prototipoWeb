import { aErrorDominio } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import type { EstadoAsistencia } from '@/types/dominio';

/** Pasar lista y ajustar horas (HU07, HU09). El RPC valida elegibilidad, horas y solapes. */
export interface RegistroManual {
  jornadaId: string;
  participanteId: string;
  estado: EstadoAsistencia;
  motivoAusencia?: string;
  horaEntrada?: string;
  horaSalida?: string;
  minutosReconocidos?: number;
  motivoAjuste?: string;
}

/** Devuelve el id del registro creado o actualizado. */
export async function registrarAsistenciaManual(registro: RegistroManual): Promise<string> {
  const { data, error } = await supabase.rpc('registrar_asistencia_manual', {
    p_jornada_id: registro.jornadaId,
    p_participante_id: registro.participanteId,
    p_estado: registro.estado,
    p_motivo_ausencia: registro.motivoAusencia,
    p_hora_entrada: registro.horaEntrada,
    p_hora_salida: registro.horaSalida,
    p_minutos_reconocidos: registro.minutosReconocidos,
    p_motivo_ajuste: registro.motivoAjuste,
  });
  if (error) throw aErrorDominio(error);
  return (data as unknown as { id: string }).id;
}

/** Deja a la persona "sin registro" en la jornada (HU07). Repetirlo no falla. */
export async function eliminarRegistroAsistencia(jornadaId: string, participanteId: string): Promise<void> {
  const { error } = await supabase.rpc('eliminar_registro_asistencia', {
    p_jornada_id: jornadaId,
    p_participante_id: participanteId,
  });
  if (error) throw aErrorDominio(error);
}

/** Aprueba pendientes (HU12): los indicados o todos. El servidor omite los que no se pueden. */
export async function aprobarAsistencias(
  jornadaId: string,
  asistenciaIds?: string[],
): Promise<{ aprobados: number; omitidos: number }> {
  const { data, error } = await supabase.rpc('aprobar_asistencias', {
    p_jornada_id: jornadaId,
    p_asistencia_ids: asistenciaIds,
  });
  if (error) throw aErrorDominio(error);
  return data as unknown as { aprobados: number; omitidos: number };
}
