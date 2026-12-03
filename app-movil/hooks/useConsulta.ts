import { useFocusEffect } from 'expo-router';
import { type DependencyList, useCallback, useRef, useState } from 'react';

import { aErrorDominio } from '@/lib/errores';
import type { ErrorDominio } from '@/types/dominio';

export type EstadoConsulta = 'cargando' | 'listo' | 'vacio' | 'error';

export interface ResultadoConsulta<T> {
  /** Ultimo dato recibido. Se conserva mientras se recarga para no parpadear. */
  datos: T | undefined;
  estado: EstadoConsulta;
  error: ErrorDominio | null;
  /** `true` mientras se vuelve a consultar con datos ya visibles. */
  recargando: boolean;
  /** Reintento seguro (RNF04) y recarga despues de una accion. */
  recargar: () => Promise<void>;
}

interface OpcionesConsulta<T> {
  /** Decide si el resultado cuenta como vacio. Por defecto: arreglo sin elementos. */
  esVacio?: (datos: T) => boolean;
}

function vacioPorDefecto(datos: unknown): boolean {
  return Array.isArray(datos) && datos.length === 0;
}

/**
 * Lee datos remotos desde un servicio de `lib/servicios/` (ADR-007).
 * Vuelve a consultar cada vez que la pantalla recupera el foco y cuando
 * cambian `deps`. Si llegan dos respuestas, solo se usa la mas reciente.
 */
export function useConsulta<T>(
  consultar: () => Promise<T>,
  deps: DependencyList,
  opciones: OpcionesConsulta<T> = {},
): ResultadoConsulta<T> {
  const [datos, setDatos] = useState<T | undefined>(undefined);
  const [estado, setEstado] = useState<EstadoConsulta>('cargando');
  const [error, setError] = useState<ErrorDominio | null>(null);
  const [recargando, setRecargando] = useState(false);
  const ultimaPeticion = useRef(0);
  // En una ref: si se pasa una funcion en linea, `recargar` no cambia en cada render.
  const esVacio = useRef(opciones.esVacio ?? vacioPorDefecto);
  esVacio.current = opciones.esVacio ?? vacioPorDefecto;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ejecutar = useCallback(consultar, deps);

  // Si cambian `deps` (otro grupo, otra cuenta), los datos anteriores no se muestran.
  const [origen, setOrigen] = useState(() => ejecutar);
  if (origen !== ejecutar) {
    setOrigen(() => ejecutar);
    setDatos(undefined);
    setError(null);
    setEstado('cargando');
  }

  const recargar = useCallback(async () => {
    const peticion = ++ultimaPeticion.current;
    setRecargando(true);
    try {
      const resultado = await ejecutar();
      if (peticion !== ultimaPeticion.current) return;
      setDatos(resultado);
      setError(null);
      setEstado(esVacio.current(resultado) ? 'vacio' : 'listo');
    } catch (e) {
      if (peticion !== ultimaPeticion.current) return;
      setError(aErrorDominio(e));
      setEstado('error');
    } finally {
      if (peticion === ultimaPeticion.current) setRecargando(false);
    }
  }, [ejecutar]);

  useFocusEffect(
    useCallback(() => {
      void recargar();
    }, [recargar]),
  );

  return { datos, estado, error, recargando, recargar };
}
