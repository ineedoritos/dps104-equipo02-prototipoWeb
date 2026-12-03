import dayjs from 'dayjs';

import { aErrorDominio } from '@/lib/errores';
import { horaEnZona } from '@/lib/fecha';
import { usuarioActualId } from '@/lib/servicios/cuenta';
import { supabase } from '@/lib/supabase';
import type { LecturaUbicacion } from '@/lib/ubicacion';
import type { CodigoQR, Jornada, ResultadoRegistroQR, TipoConfirmacionQR } from '@/types/dominio';

/** QR de jornada (HU08). El codigo lo genera la base; el escaneo lo valida el RPC. */

/** Duraciones que puede elegir el responsable (HU08 CA01). */
export const VIGENCIAS_MINUTOS = [5, 10, 15, 30] as const;
export type VigenciaMinutos = (typeof VIGENCIAS_MINUTOS)[number];
export const VIGENCIA_PREDETERMINADA: VigenciaMinutos = 15;

const COLUMNAS = 'id, jornada_id, codigo_hash, expira_en, revocado_en, generado_por, creado_en';

export async function obtenerCodigoVigente(jornadaId: string): Promise<CodigoQR | null> {
  const { data, error } = await supabase
    .from('codigos_qr')
    .select(COLUMNAS)
    .eq('jornada_id', jornadaId)
    .is('revocado_en', null)
    .gt('expira_en', dayjs().toISOString())
    .order('creado_en', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw aErrorDominio(error);
  return data;
}

/** Revoca el anterior y crea uno que vence a los `minutos` o al terminar la jornada (HU08 CA01). */
export async function generarCodigo(jornada: Jornada, minutos: VigenciaMinutos): Promise<CodigoQR> {
  const usuarioId = await usuarioActualId();
  const revocado = await supabase
    .from('codigos_qr')
    .update({ revocado_en: dayjs().toISOString() })
    .eq('jornada_id', jornada.id)
    .is('revocado_en', null);
  if (revocado.error) throw aErrorDominio(revocado.error);

  const porTiempo = dayjs().add(minutos, 'minute');
  const finJornada = dayjs(jornada.fin_en);
  const { data, error } = await supabase
    .from('codigos_qr')
    .insert({
      jornada_id: jornada.id,
      expira_en: (porTiempo.isBefore(finJornada) ? porTiempo : finJornada).toISOString(),
      generado_por: usuarioId,
    })
    .select(COLUMNAS)
    .single();
  if (error) throw aErrorDominio(error);
  return data;
}

export async function registrarAsistenciaQR(
  codigo: string,
  ubicacion?: LecturaUbicacion,
): Promise<ResultadoRegistroQR> {
  const { data, error } = await supabase.rpc('registrar_asistencia_qr', {
    p_codigo: codigo.trim().toLowerCase(),
    p_latitud: ubicacion?.latitud,
    p_longitud: ubicacion?.longitud,
    p_precision_metros: ubicacion ? Math.round(ubicacion.precision_metros) : undefined,
  });
  if (error) throw aErrorDominio(error);

  // Forma del jsonb que devuelve el RPC.
  const { tipo_marca, asistencia } = data as unknown as {
    tipo_marca: TipoConfirmacionQR | 'ya_registrada' | 'completa';
    asistencia: ResultadoRegistroQR['asistencia'];
  };
  return {
    tipo: tipo_marca === 'ya_registrada' || tipo_marca === 'completa' ? 'ya_completa' : tipo_marca,
    horaTexto: horaEnZona().slice(0, 5),
    duracionMinutos: asistencia.duracion_minutos,
    asistencia,
  };
}
