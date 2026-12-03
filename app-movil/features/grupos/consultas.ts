import { useQuery } from '@tanstack/react-query';

import { useRecargarAlEnfocar } from '@/hooks/useRecargarAlEnfocar';
import { claves } from '@/lib/claves';
import { reflejarDatosDeGrupo } from '@/lib/puenteMock';
import { obtenerDatosDeGrupo } from '@/lib/servicios/datosGrupo';
import { obtenerMisGrupos } from '@/lib/servicios/grupos';
import { obtenerReporteGrupo } from '@/lib/servicios/reportes';
import type { UsuarioCuenta } from '@/types/dominio';

/** Datos de un grupo, compartidos por todas sus pantallas. `null` = no visible para mi. */
export function useGrupoQuery(grupoId: string) {
  return useQuery({
    queryKey: claves.grupo(grupoId),
    queryFn: async () => {
      const datos = await obtenerDatosDeGrupo(grupoId);
      // Temporal (ADR-008): fotos, revisiones y notificaciones aun leen el mock.
      reflejarDatosDeGrupo(grupoId, datos);
      return datos;
    },
    enabled: Boolean(grupoId),
  });
}

export function useMisGruposQuery() {
  const consulta = useQuery({ queryKey: claves.misGrupos, queryFn: obtenerMisGrupos });
  useRecargarAlEnfocar(consulta.refetch);
  return consulta;
}

/** Reporte del grupo para un periodo; solo lo pide un responsable. */
export function useReporteQuery(
  grupoId: string,
  rango: { fechaDesde: string | null; fechaHasta: string | null },
  usuarios: Map<string, UsuarioCuenta>,
  habilitada: boolean,
) {
  return useQuery({
    queryKey: claves.reporte(grupoId, rango.fechaDesde, rango.fechaHasta),
    queryFn: () => obtenerReporteGrupo(grupoId, rango, usuarios),
    enabled: habilitada && Boolean(grupoId),
  });
}
