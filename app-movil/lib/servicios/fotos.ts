import { File } from 'expo-file-system';

import { aErrorDominio } from '@/lib/errores';
import { usuarioActualId } from '@/lib/servicios/cuenta';
import { supabase } from '@/lib/supabase';
import { ErrorDominio, type FotoEvidencia, type OrigenFoto } from '@/types/dominio';

/** Fotos de evidencia (HU10): archivo en el bucket privado `evidencias` y fila en `fotos_jornada`. */

const BUCKET = 'evidencias';
/** Los enlaces firmados caducan; la consulta los renueva al volver a la pantalla. */
const SEGUNDOS_ENLACE = 60 * 60;

const EXTENSIONES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
};

export async function obtenerFotos(jornadaId: string): Promise<FotoEvidencia[]> {
  const { data, error } = await supabase
    .from('fotos_jornada')
    .select(
      'id, jornada_id, autor_id, ruta_storage, origen, retirada_en, retirada_por, creado_en, autor:usuarios!autor_id(nombre)',
    )
    .eq('jornada_id', jornadaId)
    .is('retirada_en', null)
    .order('creado_en', { ascending: false });
  if (error) throw aErrorDominio(error);
  if (data.length === 0) return [];

  const enlaces = await supabase.storage.from(BUCKET).createSignedUrls(
    data.map((foto) => foto.ruta_storage),
    SEGUNDOS_ENLACE,
  );
  if (enlaces.error) throw aErrorDominio(enlaces.error);
  const urlPorRuta = new Map(enlaces.data.map((e) => [e.path, e.signedUrl]));

  return data.map(({ autor, origen, ...foto }) => ({
    ...foto,
    origen: origen as OrigenFoto,
    autorNombre: autor?.nombre ?? 'Integrante',
    url: urlPorRuta.get(foto.ruta_storage) ?? '',
  }));
}

export interface FotoNueva {
  /** Elegido por el telefono: reintentar no duplica ni el archivo ni la fila. */
  id: string;
  grupoId: string;
  jornadaId: string;
  uri: string;
  mimeType: string;
  origen: OrigenFoto;
}

export async function subirFoto({ id, grupoId, jornadaId, uri, mimeType, origen }: FotoNueva): Promise<void> {
  const autorId = await usuarioActualId();
  const tipo = EXTENSIONES[mimeType] ? mimeType : 'image/jpeg';
  const ruta = `${grupoId}/${jornadaId}/${id}.${EXTENSIONES[tipo]}`;

  const bytes = await new File(uri).arrayBuffer();
  const subida = await supabase.storage.from(BUCKET).upload(ruta, bytes, { contentType: tipo });
  // "Ya existe" significa que un intento anterior alcanzo a subir el archivo.
  if (subida.error && !/already exists|duplicate/i.test(subida.error.message)) {
    if (/row-level security/i.test(subida.error.message)) {
      throw new ErrorDominio('ERR_VALIDACION', 'Esta jornada ya no admite fotografías.');
    }
    throw aErrorDominio(subida.error);
  }

  const { error } = await supabase
    .from('fotos_jornada')
    .insert({ id, jornada_id: jornadaId, autor_id: autorId, ruta_storage: ruta, origen });
  if (error && error.code !== '23505') throw aErrorDominio(error);
}

export interface ResultadoRetiroFotos {
  actualizadas: string[];
  noActualizadas: string[];
  cantidadActualizada: number;
}

/** Resultado confirmado pero incompleto; tambien lo reciben los consumidores de una sola foto. */
export class RetiroFotosIncompleto extends ErrorDominio {
  constructor(public readonly resultado: ResultadoRetiroFotos) {
    super(
      'ERR_NO_AUTORIZADO',
      `Se retiraron ${resultado.cantidadActualizada} de ${resultado.actualizadas.length + resultado.noActualizadas.length} fotografías. Revisa la galería antes de volver a intentar.`,
    );
  }
}

/** Retira fotos (HU10 CA04): deja constancia de los IDs confirmados por el servidor. */
export async function retirarFotos(ids: string[]): Promise<ResultadoRetiroFotos> {
  const solicitadas = [...new Set(ids)];
  if (solicitadas.length === 0) return { actualizadas: [], noActualizadas: [], cantidadActualizada: 0 };
  const usuarioId = await usuarioActualId();
  const { data, error } = await supabase
    .from('fotos_jornada')
    .update({ retirada_en: new Date().toISOString(), retirada_por: usuarioId })
    .in('id', solicitadas)
    .is('retirada_en', null)
    .select('id');
  if (error) throw aErrorDominio(error);
  const actualizadas = data.map((foto) => foto.id);
  const confirmadas = new Set(actualizadas);
  const resultado = {
    actualizadas,
    noActualizadas: solicitadas.filter((id) => !confirmadas.has(id)),
    cantidadActualizada: actualizadas.length,
  };
  if (resultado.noActualizadas.length > 0) throw new RetiroFotosIncompleto(resultado);
  return resultado;
}
