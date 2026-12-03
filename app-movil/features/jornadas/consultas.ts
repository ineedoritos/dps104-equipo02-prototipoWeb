import { useQuery } from '@tanstack/react-query';

import { useRecargarAlEnfocar } from '@/hooks/useRecargarAlEnfocar';
import { claves } from '@/lib/claves';
import { obtenerFotos } from '@/lib/servicios/fotos';
import { obtenerSolicitudes } from '@/lib/servicios/revisiones';

/** Fotos visibles de una jornada. */
export function useFotosQuery(grupoId: string, jornadaId: string) {
  const consulta = useQuery({
    queryKey: claves.fotos(grupoId, jornadaId),
    queryFn: () => obtenerFotos(jornadaId),
    enabled: Boolean(jornadaId),
  });
  useRecargarAlEnfocar(consulta.refetch);
  return consulta;
}

/** Solicitudes de revision de una jornada: las mias o, siendo responsable, todas. */
export function useSolicitudesQuery(grupoId: string, jornadaId: string) {
  const consulta = useQuery({
    queryKey: claves.solicitudes(grupoId, jornadaId),
    queryFn: () => obtenerSolicitudes(jornadaId),
    enabled: Boolean(jornadaId),
  });
  useRecargarAlEnfocar(consulta.refetch);
  return consulta;
}
