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

export async function registrarAsistenciaManual(registro: RegistroManual): Promise<void> {
  const { error } = await supabase.rpc('registrar_asistencia_manual', {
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
}
