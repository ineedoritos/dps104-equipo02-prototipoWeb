import { aErrorDominio } from '@/lib/errores';
import { validarRangoHorarioJornada } from '@/lib/horarioJornada';
import { aJornada, COLUMNAS_JORNADA, type FilaJornada } from '@/lib/servicios/mapeos';
import { supabase } from '@/lib/supabase';
import { ErrorDominio, type Jornada, type OrigenUbicacion } from '@/types/dominio';

/** Jornadas (HU05, HU06). La RLS decide quien puede verlas y cambiarlas. */

export interface DatosJornada {
  titulo: string;
  descripcion: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  refLatitud: number | null;
  refLongitud: number | null;
  refUbicacionEn: string | null;
  refPrecisionMetros: number | null;
  refOrigen: OrigenUbicacion | null;
  refDireccion: string | null;
}

function columnas(datos: DatosJornada, usaUbicacion: boolean) {
  const { inicioISO, finISO } = validarRangoHorarioJornada(datos.fecha, datos.horaInicio, datos.horaFin);
  return {
    titulo: datos.titulo.trim(),
    descripcion: datos.descripcion.trim(),
    inicio_en: inicioISO,
    fin_en: finISO,
    ref_latitud: usaUbicacion ? datos.refLatitud : null,
    ref_longitud: usaUbicacion ? datos.refLongitud : null,
    ref_ubicacion_en: usaUbicacion ? datos.refUbicacionEn : null,
    ref_precision_metros: usaUbicacion ? datos.refPrecisionMetros : null,
    ref_origen: usaUbicacion ? datos.refOrigen : null,
    ref_direccion: usaUbicacion ? datos.refDireccion : null,
  };
}

/** Crea la jornada copiando la configuracion vigente del grupo (HU05 CA02). */
export async function crearJornada(id: string, grupoId: string, datos: DatosJornada): Promise<Jornada> {
  const grupo = await supabase
    .from('grupos')
    .select(
      'modalidad_asistencia, control_horas, gps_habilitado, radio_metros, modo_fotos, requiere_validacion, notificaciones_habilitadas',
    )
    .eq('id', grupoId)
    .single();
  if (grupo.error) throw aErrorDominio(grupo.error);

  const grupoData = grupo.data as any;
  const { data, error } = await supabase
    .from('jornadas')
    .insert({ id, grupo_id: grupoId, ...grupoData, ...columnas(datos, Boolean(grupoData.gps_habilitado)) } as any)
    .select(COLUMNAS_JORNADA)
    .single();
  if (!error) return aJornada(data as unknown as FilaJornada);

  // Pudo crearse y perderse la respuesta (mala se��al o reintento).
  const previa = await supabase.from('jornadas').select(COLUMNAS_JORNADA).eq('id', id).maybeSingle();
  if (previa.data) return aJornada(previa.data as unknown as FilaJornada);
  throw aErrorDominio(error);
}

async function actualizar(jornadaId: string, cambios: Partial<Jornada>): Promise<Jornada> {
  const { data, error } = await (supabase.from('jornadas') as any)
    .update(cambios)
    .eq('id', jornadaId)
    .eq('cancelada', false)
    .select(COLUMNAS_JORNADA)
    .maybeSingle();
  if (error) throw aErrorDominio(error);
  // Sin filas: la RLS lo rechazo o la jornada ya estaba cancelada.
  if (!data) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No puedes cambiar esta jornada o ya fue cancelada.');
  }
  return aJornada(data as unknown as FilaJornada);
}

/** Con registros, el trigger deja fijo el horario (HU05 CA03). */
export function editarJornada(existente: Jornada, datos: DatosJornada): Promise<Jornada> {
  return actualizar(existente.id, columnas(datos, existente.gps_habilitado));
}

export function cancelarJornada(jornadaId: string): Promise<Jornada> {
  return actualizar(jornadaId, { cancelada: true });
}

/** Fija el punto de referencia de la jornada (HU11). */
export function confirmarUbicacion(
  jornadaId: string,
  lectura: { latitud: number; longitud: number; precision_metros: number; lugar?: string | null },
): Promise<Jornada> {
  return actualizar(jornadaId, {
    ref_latitud: lectura.latitud,
    ref_longitud: lectura.longitud,
    ref_ubicacion_en: new Date().toISOString(),
    ref_precision_metros: Math.round(lectura.precision_metros),
    ref_origen: 'gps',
    ref_direccion: lectura.lugar ?? null,
  });
}
