import { aErrorDominio } from '@/lib/errores';
import { usuarioActualId } from '@/lib/servicios/cuenta';
import { supabase } from '@/lib/supabase';
import { ErrorDominio, type EstadoSolicitud, type SolicitudConNombre } from '@/types/dominio';

/** Solicitudes de revision (HU13). La RLS entrega las propias o, al responsable, todas. */

export async function obtenerSolicitudes(jornadaId: string): Promise<SolicitudConNombre[]> {
  const { data, error } = await supabase
    .from('solicitudes_revision')
    .select(
      'id, jornada_id, participante_id, motivo_solicitud, estado, motivo_resolucion, resuelta_por, creado_en, resuelta_en, participante:usuarios!participante_id(nombre)',
    )
    .eq('jornada_id', jornadaId)
    .order('creado_en', { ascending: false });
  if (error) throw aErrorDominio(error);

  return data.map(({ participante, estado, ...solicitud }) => ({
    ...solicitud,
    estado: estado as EstadoSolicitud,
    nombre: participante?.nombre ?? 'Integrante',
  }));
}

/** `id` lo elige el telefono: reintentar tras perder la respuesta no es "ya tienes una". */
export async function crearSolicitud(id: string, jornadaId: string, motivo: string): Promise<void> {
  const participanteId = await usuarioActualId();
  const { error } = await supabase
    .from('solicitudes_revision')
    .insert({ id, jornada_id: jornadaId, participante_id: participanteId, motivo_solicitud: motivo });
  if (!error) return;
  if (error.code !== '23505') throw aErrorDominio(error);

  const previa = await supabase.from('solicitudes_revision').select('id').eq('id', id).maybeSingle();
  if (previa.error) throw aErrorDominio(previa.error);
  if (!previa.data) {
    throw new ErrorDominio('ERR_SOLICITUD_PENDIENTE', 'Ya tienes una solicitud pendiente para esta jornada.');
  }
}

export async function resolverSolicitud(
  id: string,
  estado: Exclude<EstadoSolicitud, 'pendiente'>,
  motivo: string,
): Promise<void> {
  const usuarioId = await usuarioActualId();
  const { data, error } = await supabase
    .from('solicitudes_revision')
    .update({ estado, motivo_resolucion: motivo, resuelta_por: usuarioId, resuelta_en: new Date().toISOString() })
    .eq('id', id)
    .eq('estado', 'pendiente')
    .select('id');
  if (error) throw aErrorDominio(error);
  if (data.length === 0) {
    throw new ErrorDominio('ERR_VALIDACION', 'Esta solicitud ya fue atendida.');
  }
}
