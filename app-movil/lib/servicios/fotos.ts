import { File } from 'expo-file-system';

import { aErrorDominio } from '@/lib/errores';
import { usuarioActualId } from '@/lib/servicios/cuenta';
import { supabase } from '@/lib/supabase';
import { ErrorDominio, type FotoEvidencia, type OrigenFoto } from '@/types/dominio';

/** Fotos de evidencia (HU10): archivo en el bucket privado `evidencias` y fila en `fotos_jornada`. */

const BUCKET = 'evidencias';
/** Los enlaces firmados caducan; la consulta los renueva al volver a la pantalla. */
const SEGUNDOS_ENLACE = 60 * 60;
const MAXIMO_POR_CARPETA = 1000;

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

/** Retira fotos (HU10 CA04): dejan de verse; las asistencias no cambian. */
export async function retirarFotos(ids: string[]): Promise<void> {
  const usuarioId = await usuarioActualId();
  const { data, error } = await supabase
    .from('fotos_jornada')
    .update({ retirada_en: new Date().toISOString(), retirada_por: usuarioId })
    .in('id', ids)
    .select('id');
  if (error) throw aErrorDominio(error);
  if (data.length < ids.length) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'No pudimos retirar todas las fotografías.');
  }
}

async function listar(carpeta: string): Promise<string[]> {
  const { data, error } = await supabase.storage.from(BUCKET).list(carpeta, { limit: MAXIMO_POR_CARPETA });
  if (error) throw aErrorDominio(error);
  return data.map((entrada) => `${carpeta}/${entrada.name}`);
}

/** Borra los archivos del grupo antes de eliminarlo: la cascada de la base solo borra las filas. */
export async function borrarArchivosDeGrupo(grupoId: string): Promise<void> {
  const carpetas = await listar(grupoId);
  const archivos = (await Promise.all(carpetas.map(listar))).flat();
  if (archivos.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(archivos);
  if (error) throw aErrorDominio(error);
}
