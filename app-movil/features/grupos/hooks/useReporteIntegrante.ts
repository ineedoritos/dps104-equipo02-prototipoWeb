import { useReporteQuery } from '@/features/grupos/consultas';
import { asistenciaDe, integrantesActivos } from '@/features/grupos/modelo';
import { rangoDePeriodo, type PeriodoReporte } from '@/features/grupos/periodo';
import { useContextoGrupo, useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { fechaEnZona } from '@/lib/fecha';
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

  const rango = rangoDePeriodo({ periodo, desde, hasta });
  const usuarios = new Map(integrantesActivos(contexto.datos).map((u) => [u.usuario_id, u.usuario]));
  const consulta = useReporteQuery(contexto.grupoId, rango, usuarios, contexto.esResponsable);
  const fila = consulta.data?.filas.find((item) => item.participante.id === participanteId);

  const registros: { jornada: Jornada; asistencia: Asistencia }[] = [...(contexto.datos?.jornadas ?? [])]
    .sort((a, b) => b.inicio_en.localeCompare(a.inicio_en))
    .flatMap((jornada) => {
      const fecha = fechaEnZona(jornada.inicio_en);
      const fuera =
        (rango.fechaDesde && fecha < rango.fechaDesde) || (rango.fechaHasta && fecha > rango.fechaHasta);
      const asistencia = asistenciaDe(contexto.datos, jornada.id, participanteId);
      return jornada.cancelada || fuera || !asistencia ? [] : [{ jornada, asistencia }];
    });

  return { ...contexto, consulta, fila, registros, volver };
}
