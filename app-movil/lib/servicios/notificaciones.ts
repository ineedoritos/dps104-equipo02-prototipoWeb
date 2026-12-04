import { aErrorDominio } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import type { NotificacionConGrupo, TipoEventoNotificacion } from '@/types/dominio';

/** Bandeja de avisos (HU16). Los crea el servidor; la RLS entrega solo los propios. */

const MAXIMO = 100;

export async function obtenerNotificaciones(): Promise<NotificacionConGrupo[]> {
  const { data, error } = await supabase
    .from('notificaciones')
    .select(
      'id, usuario_id, jornada_id, tipo_evento, clave_unica, titulo, mensaje, leida, creado_en, jornada:jornadas(grupo:grupos(id, nombre))',
    )
    .order('creado_en', { ascending: false })
    .limit(MAXIMO);
  if (error) throw aErrorDominio(error);

  return data.map(({ jornada, tipo_evento, ...aviso }) => ({
    ...aviso,
    tipo_evento: tipo_evento as TipoEventoNotificacion,
    // `null` si la jornada ya no es visible (por ejemplo, sali del grupo).
    grupo: jornada?.grupo ?? null,
  }));
}

/** Marca como leidas las indicadas o, sin lista, todas las pendientes. */
export async function marcarLeidas(ids?: string[]): Promise<void> {
  const consulta = supabase.from('notificaciones').update({ leida: true }).eq('leida', false);
  const { error } = await (ids ? consulta.in('id', ids) : consulta);
  if (error) throw aErrorDominio(error);
}
