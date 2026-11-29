import { crearCliente } from '@/lib/httpCliente';

export interface SugerenciaLugar {
  id: string;
  nombre: string;
  detalle: string;
  latitud: number;
  longitud: number;
}

export interface ProveedorLugares {
  buscar(texto: string, signal?: AbortSignal): Promise<SugerenciaLugar[]>;
}

/** Limites geograficos de El Salvador (oeste, sur, este, norte). */
const EL_SALVADOR_BBOX = '-90.13,13.15,-87.68,14.45';
const MIN_LON = -90.13;
const MAX_LON = -87.68;
const MIN_LAT = 13.15;
const MAX_LAT = 14.45;
const LIMITE_SUGERENCIAS = 5;
export const MIN_CARACTERES_BUSQUEDA = 3;
export const ESPERA_BUSQUEDA_MS = 400;

interface PhotonProperties {
  osm_id?: number;
  osm_type?: string;
  name?: string;
  street?: string;
  district?: string;
  city?: string;
  county?: string;
  state?: string;
  country?: string;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: PhotonProperties;
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

const clientePhoton = crearCliente('https://photon.komoot.io');

function dentroDeElSalvador(latitud: number, longitud: number): boolean {
  return (
    latitud >= MIN_LAT &&
    latitud <= MAX_LAT &&
    longitud >= MIN_LON &&
    longitud <= MAX_LON
  );
}

function construirDetalle(props: PhotonProperties, nombre: string): string {
  const candidatos = [props.city ?? props.county ?? props.district, props.state];
  const partes: string[] = [];

  for (const candidato of candidatos) {
    const limpio = candidato?.trim();
    if (!limpio) continue;
    if (limpio.toLowerCase() === nombre.toLowerCase()) continue;
    if (partes.some((p) => p.toLowerCase() === limpio.toLowerCase())) continue;
    partes.push(limpio);
  }

  return partes.join(', ');
}

function mapearFeature(feature: PhotonFeature, indice: number): SugerenciaLugar | null {
  const coords = feature.geometry?.coordinates;
  const props = feature.properties;
  if (!coords || coords.length < 2 || !props) {
    return null;
  }

  const [longitud, latitud] = coords;
  if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) {
    return null;
  }
  if (!dentroDeElSalvador(latitud, longitud)) {
    return null;
  }

  const nombre = (props.name ?? props.street ?? props.city ?? '').trim();
  if (!nombre) {
    return null;
  }

  const detalle = construirDetalle(props, nombre);
  const idBase = props.osm_id != null ? `${props.osm_type ?? 'osm'}-${props.osm_id}` : `lug-${indice}`;

  return {
    id: `${idBase}-${indice}`,
    nombre,
    detalle,
    latitud,
    longitud,
  };
}

export const proveedorPhoton: ProveedorLugares = {
  async buscar(texto: string, signal?: AbortSignal): Promise<SugerenciaLugar[]> {
    const consulta = texto.trim();
    if (consulta.length < MIN_CARACTERES_BUSQUEDA) {
      return [];
    }

    const { data } = await clientePhoton.get<PhotonResponse>('/api/', {
      params: {
        q: consulta,
        bbox: EL_SALVADOR_BBOX,
        limit: LIMITE_SUGERENCIAS,
      },
      signal,
    });

    const features = Array.isArray(data?.features) ? data.features : [];
    const resultados: SugerenciaLugar[] = [];
    for (let i = 0; i < features.length; i += 1) {
      const mapeado = mapearFeature(features[i], i);
      if (mapeado) {
        resultados.push(mapeado);
      }
      if (resultados.length >= LIMITE_SUGERENCIAS) {
        break;
      }
    }

    return resultados;
  },
};

export function buscarLugares(texto: string, signal?: AbortSignal): Promise<SugerenciaLugar[]> {
  return proveedorPhoton.buscar(texto, signal);
}

export function formatearDireccionLugar(sugerencia: SugerenciaLugar): string {
  return sugerencia.detalle ? `${sugerencia.nombre}, ${sugerencia.detalle}` : sugerencia.nombre;
}

/**
 * Resuelve el nombre cercano (calle, colonia o lugar + ciudad) a partir de
 * coordenadas usando Photon reverse sobre httpCliente. Devuelve `null` si falla.
 */
export async function obtenerDireccionReversaPhoton(
  latitud: number,
  longitud: number,
): Promise<string | null> {
  try {
    const { data } = await clientePhoton.get<PhotonResponse>('/reverse', {
      params: {
        lat: latitud,
        lon: longitud,
        limit: 1,
      },
    });
    const feature = data?.features?.[0];
    if (!feature) return null;
    const props = feature.properties;
    if (!props) return null;

    const candidatos = [
      props.name,
      props.street,
      props.district,
      props.city ?? props.county,
      props.state,
    ];
    const partes: string[] = [];
    for (const candidato of candidatos) {
      const limpio = candidato?.trim();
      if (!limpio) continue;
      if (partes.some((p) => p.toLowerCase() === limpio.toLowerCase())) continue;
      partes.push(limpio);
      if (partes.length === 2) break;
    }
    return partes.length > 0 ? partes.join(', ') : null;
  } catch {
    return null;
  }
}
