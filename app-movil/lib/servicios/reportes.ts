import { aErrorDominio } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import type { FilaReporteGrupo, ResumenReporteGrupo, UsuarioCuenta } from '@/types/dominio';

/** Reporte del grupo (HU15): lo calcula el RPC `obtener_reporte_grupo`, solo para responsables. */
export async function obtenerReporteGrupo(
  grupoId: string,
  rango: { fechaDesde: string | null; fechaHasta: string | null },
  usuarios: Map<string, UsuarioCuenta>,
): Promise<ResumenReporteGrupo> {
  const { data, error } = await supabase.rpc('obtener_reporte_grupo', {
    p_grupo_id: grupoId,
    p_desde: rango.fechaDesde ?? undefined,
    p_hasta: rango.fechaHasta ?? undefined,
  });
  if (error) throw aErrorDominio(error);

  const filas: FilaReporteGrupo[] = data.map((f) => ({
    participante: usuarios.get(f.usuario_id) ?? { id: f.usuario_id, nombre: f.nombre, correo: '', creado_en: '' },
    presentes: f.presentes,
    ausentesSinMotivo: f.ausentes_sin_motivo,
    justificadas: f.justificadas,
    motivosJustificadas: (f.motivos_justificadas as { motivo: string }[]).map((m) => m.motivo),
    tasaAsistencia: f.tasa_asistencia,
    minutosRegistrados: f.minutos_registrados,
    minutosReconocidos: f.minutos_reconocidos,
    minutosPendientes: f.minutos_pendientes,
  }));
  const sumar = (campo: 'presentes' | 'justificadas' | 'ausentesSinMotivo') =>
    filas.reduce((total, fila) => total + fila[campo], 0);

  return {
    filas,
    totalPresentes: sumar('presentes'),
    totalJustificadas: sumar('justificadas'),
    totalAusentesSinMotivo: sumar('ausentesSinMotivo'),
  };
}
