import * as Location from 'expo-location';

export interface Coordenadas {
  latitud: number;
  longitud: number;
}

export interface LecturaUbicacion extends Coordenadas {
  precision_metros: number;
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
const PUNTO_BASE_SAN_SALVADOR: Coordenadas = {
  latitud: 13.7013,
  longitud: -89.2244,
};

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
        accuracy: Location.Accuracy.High,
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

    return {
      latitud: latitude,
      longitud: longitude,
      precision_metros: Math.round(accuracy),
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
    };
  }

  if (caso === 'poca_precision') {
    return {
      latitud: base.latitud + 0.0001,
      longitud: base.longitud,
      precision_metros: 120,
    };
  }

  return {
    latitud: base.latitud + 0.0001,
    longitud: base.longitud,
    precision_metros: 12,
  };
}
