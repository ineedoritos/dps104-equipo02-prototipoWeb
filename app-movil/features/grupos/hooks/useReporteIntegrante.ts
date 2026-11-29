import { useContextoGrupo, useParametro } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { fechaEnZona } from '@/lib/fecha';
import {
  obtenerAsistenciasDeJornada,
  obtenerJornadasDeGrupo,
  obtenerReporteGrupo,
  rangoDePeriodo,
  type PeriodoReporte,
} from '@/lib/gruposStore';
import { rutas } from '@/lib/rutas';
import type { Asistencia, Jornada } from '@/types/dominio';

const PERIODOS: readonly PeriodoReporte[] = ['7d', 'mes', 'todo', 'personalizado'];

/** Reporte de integrante (12a): totales y registros del periodo que se eligio en Reportes. */
export function useReporteIntegrante() {
  const contexto = useContextoGrupo();
  const participanteId = useParametro('participanteId');
  const periodoParam = useParametro('periodo');
  const desde = useParametro('desde');
  const hasta = useParametro('hasta');
  const volver = useVolver(rutas.reportes(contexto.grupoId));

  const periodo = (PERIODOS as readonly string[]).includes(periodoParam)
    ? (periodoParam as PeriodoReporte)
    : 'mes';

  const datos = useDatosStore(() => {
    if (!contexto.grupoId || !contexto.esResponsable) return null;
    const filtro = { periodo, desde, hasta };
    const fila = obtenerReporteGrupo(contexto.grupoId, filtro).filas.find(
      (item) => item.participante.id === participanteId,
    );
    const { fechaDesde, fechaHasta } = rangoDePeriodo(filtro);
    const registros: Array<{ jornada: Jornada; asistencia: Asistencia }> = [];
    for (const jornada of obtenerJornadasDeGrupo(contexto.grupoId)) {
      const fecha = fechaEnZona(jornada.inicio_en);
      if (jornada.cancelada || (fechaDesde && fecha < fechaDesde) || (fechaHasta && fecha > fechaHasta)) {
        continue;
      }
      const asistencia = obtenerAsistenciasDeJornada(jornada.id).find(
        (item) => item.participante_id === participanteId,
      );
      if (asistencia) registros.push({ jornada, asistencia });
    }
    return { fila, registros: registros.reverse() };
  });

  return { ...contexto, fila: datos?.fila, registros: datos?.registros ?? [], volver };
}
