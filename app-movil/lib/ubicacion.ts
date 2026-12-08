import * as Location from 'expo-location';

import { obtenerDireccionReversaPhoton } from '@/lib/lugares';

export interface Coordenadas {
  latitud: number;
  longitud: number;
}

export interface LecturaUbicacion extends Coordenadas {
  precision_metros: number;
  lugar?: string | null;
}

export type ResultadoUbicacion = LecturaUbicacion | 'sin_permiso' | 'sin_senal';

export type CasoUbicacionSimulada =
  | 'dentro_radio'
  | 'fuera_radio'
  | 'poca_precision'
  | 'sin_permiso'
  | 'sin_senal';

const RADIO_TIERRA_METROS = 6371000;
const TIMEOUT_GPS_MS = 15_000;
const TIMEOUT_GEOCODER_MS = 4_000;
const PUNTO_BASE_SAN_SALVADOR: Coordenadas = {
  latitud: 13.7013,
  longitud: -89.2244,
};

function formatearDireccion(dir: Location.LocationGeocodedAddress): string | null {
  const candidatos = [dir.street, dir.district, dir.city ?? dir.subregion, dir.region];
  const partes: string[] = [];

  for (const candidato of candidatos) {
    const limpio = candidato?.trim();
    if (!limpio) continue;
    const yaIncluido = partes.some((p) => p.toLowerCase() === limpio.toLowerCase());
    if (!yaIncluido) {
      partes.push(limpio);
    }
    if (partes.length === 2) break;
  }

  if (partes.length > 0) {
    return partes.join(', ');
  }

  const respaldo = dir.name?.trim() || dir.country?.trim();
  return respaldo || null;
}

async function obtenerNombreLugar(coordenadas: Coordenadas): Promise<string | null> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  try {
    const direcciones = await Promise.race([
      Location.reverseGeocodeAsync({
        latitude: coordenadas.latitud,
        longitude: coordenadas.longitud,
      }),
      new Promise<null>((resolve) => {
        temporizador = setTimeout(() => resolve(null), TIMEOUT_GEOCODER_MS);
      }),
    ]);

    if (direcciones && direcciones.length > 0) {
      const formateada = formatearDireccion(direcciones[0]);
      if (formateada) {
        return formateada;
      }
    }
  } catch {
    // Si falla el geocodificador nativo, intentamos con Photon como respaldo.
  } finally {
    if (temporizador !== undefined) {
      clearTimeout(temporizador);
    }
  }

  return obtenerDireccionReversaPhoton(coordenadas.latitud, coordenadas.longitud);
}

/** Calcula la distancia en metros entre dos coordenadas mediante Haversine. */
export function distanciaMetros(a: Coordenadas, b: Coordenadas): number {
  const aRad = (grados: number) => (grados * Math.PI) / 180;
  const dLat = aRad(b.latitud - a.latitud);
  const dLon = aRad(b.longitud - a.longitud);
  const lat1 = aRad(a.latitud);
  const lat2 = aRad(b.latitud);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return RADIO_TIERRA_METROS * c;
}

const DIRECCIONES_CARDINALES = [
  'norte',
  'noreste',
  'este',
  'sureste',
  'sur',
  'suroeste',
  'oeste',
  'noroeste',
] as const;

/** Direccion cardinal aproximada desde un punto hacia otro. */
export function direccionCardinal(desde: Coordenadas, hacia: Coordenadas): string {
  const aRad = (grados: number) => (grados * Math.PI) / 180;
  const aGrados = (rad: number) => (rad * 180) / Math.PI;
  const dLon = aRad(hacia.longitud - desde.longitud);
  const lat1 = aRad(desde.latitud);
  const lat2 = aRad(hacia.latitud);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const rumbo = (aGrados(Math.atan2(y, x)) + 360) % 360;
  const indice = Math.round(rumbo / 45) % 8;
  return DIRECCIONES_CARDINALES[indice];
}

/**
 * Mensaje claro para orientar a la persona cuando esta fuera del radio.
 * Indica cuantos metros faltan hacia el punto de referencia.
 */
export function indicacionFueraDeRadio(
  actual: Coordenadas,
  referencia: Coordenadas,
  radioMetros: number,
): { distanciaMetros: number; excesoMetros: number; direccion: string; mensaje: string } {
  const distancia = Math.round(distanciaMetros(actual, referencia));
  const exceso = Math.max(1, distancia - radioMetros);
  const direccion = direccionCardinal(actual, referencia);
  return {
    distanciaMetros: distancia,
    excesoMetros: exceso,
    direccion,
    mensaje: `Estas a ${distancia} m del punto de la jornada, fuera del radio permitido de ${radioMetros} m. Muevete aproximadamente ${exceso} m hacia el ${direccion} para acercarte al punto.`,
  };
}

/**
 * Solicita permiso en primer plano y obtiene una lectura GPS puntual (HU11).
 * Nunca solicita permiso en segundo plano ni mantiene suscripciones activas.
 */
export async function obtenerUbicacionActual(): Promise<ResultadoUbicacion> {
  let permiso: Location.LocationPermissionResponse;
  try {
    permiso = await Location.requestForegroundPermissionsAsync();
  } catch {
    return 'sin_permiso';
  }

  if (permiso.status !== Location.PermissionStatus.GRANTED) {
    return 'sin_permiso';
  }

  let temporizador: ReturnType<typeof setTimeout> | undefined;
  try {
    const posicion = await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
        mayShowUserSettingsDialog: true,
      }),
      new Promise<null>((resolve) => {
        temporizador = setTimeout(() => resolve(null), TIMEOUT_GPS_MS);
      }),
    ]);

    if (!posicion) {
      return 'sin_senal';
    }

    const { latitude, longitude, accuracy } = posicion.coords;
    if (accuracy == null || !Number.isFinite(accuracy) || accuracy < 0) {
      return 'sin_senal';
    }

    const lugar = await obtenerNombreLugar({ latitud: latitude, longitud: longitude });

    return {
      latitud: latitude,
      longitud: longitude,
      precision_metros: Math.round(accuracy),
      lugar,
    };
  } catch {
    return 'sin_senal';
  } finally {
    if (temporizador !== undefined) {
      clearTimeout(temporizador);
    }
  }
}

/**
 * Genera lecturas de prueba solo en desarrollo (__DEV__) para validar los
 * estados de error sin desplazar fisicamente el dispositivo.
 */
export function obtenerUbicacionSimulada(
  caso: CasoUbicacionSimulada,
  referencia?: Coordenadas | null,
): ResultadoUbicacion {
  if (caso === 'sin_permiso') {
    return 'sin_permiso';
  }
  if (caso === 'sin_senal') {
    return 'sin_senal';
  }

  const base = referencia ?? PUNTO_BASE_SAN_SALVADOR;

  if (caso === 'fuera_radio') {
    // +0.00315 grados de latitud equivale aproximadamente a 350 metros.
    return {
      latitud: base.latitud + 0.00315,
      longitud: base.longitud,
      precision_metros: 15,
      lugar: 'San Salvador (prueba)',
    };
  }

  if (caso === 'poca_precision') {
    return {
      latitud: base.latitud + 0.0001,
      longitud: base.longitud,
      precision_metros: 120,
      lugar: 'San Salvador (prueba)',
    };
  }

  return {
    latitud: base.latitud + 0.0001,
    longitud: base.longitud,
    precision_metros: 12,
    lugar: 'San Salvador (prueba)',
  };
}
