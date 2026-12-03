import { useQuery } from '@tanstack/react-query';

import { useRecargarAlEnfocar } from '@/hooks/useRecargarAlEnfocar';
import { claves } from '@/lib/claves';
import { obtenerDatosHistorial } from '@/lib/servicios/historial';

export function useHistorialQuery() {
  const consulta = useQuery({ queryKey: claves.historial, queryFn: obtenerDatosHistorial });
  useRecargarAlEnfocar(consulta.refetch);
  return consulta;
}
