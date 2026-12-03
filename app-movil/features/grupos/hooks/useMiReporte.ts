import { useHistorialQuery } from '@/features/historial/consultas';
import { resumirHistorial } from '@/features/historial/modelo';
import { useContextoGrupo } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { rutas } from '@/lib/rutas';

/** Mi reporte del grupo (HU14): mis totales en este grupo. */
export function useMiReporte() {
  const contexto = useContextoGrupo();
  const consulta = useHistorialQuery();
  const volver = useVolver(rutas.grupo(contexto.grupoId));

  return {
    ...contexto,
    consulta,
    volver,
    resumen: consulta.data ? resumirHistorial(consulta.data, contexto.grupoId) : undefined,
  };
}
