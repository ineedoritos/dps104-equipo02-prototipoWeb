import { useState } from 'react';

import { useContextoGrupo } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { fechaEnZona } from '@/lib/fecha';
import { obtenerReporteGrupo, type PeriodoReporte } from '@/lib/gruposStore';

/** Tasa = presentes / (presentes + ausencias) x 100 (HU15 CA02); null si no hay datos. */
export function calcularTasa(presentes: number, ausencias: number): number | null {
  const total = presentes + ausencias;
  return total === 0 ? null : Math.round((presentes / total) * 100);
}

/** Reportes (12): periodo elegido y tabla por integrante, solo lectura. */
export function useReportesGrupo() {
  const contexto = useContextoGrupo();
  const { grupoId, esResponsable } = contexto;
  const [periodo, setPeriodo] = useState<PeriodoReporte>('mes');
  const [desde, setDesde] = useState(() => `${fechaEnZona().slice(0, 8)}01`);
  const [hasta, setHasta] = useState(() => fechaEnZona());
  const [busqueda, setBusqueda] = useState('');

  const reporte = useDatosStore(() =>
    grupoId && esResponsable ? obtenerReporteGrupo(grupoId, { periodo, desde, hasta }) : null,
  );

  const ausencias = reporte ? reporte.totalJustificadas + reporte.totalAusentesSinMotivo : 0;

  // Busqueda por nombre dentro de la tabla por integrante, sin distinguir mayusculas.
  const termino = busqueda.trim().toLowerCase();
  const filasVisibles = reporte
    ? reporte.filas.filter((fila) => !termino || fila.participante.nombre.toLowerCase().includes(termino))
    : [];

  return {
    ...contexto,
    periodo,
    setPeriodo,
    desde,
    setDesde,
    hasta,
    setHasta,
    reporte,
    ausencias,
    tasa: reporte ? calcularTasa(reporte.totalPresentes, ausencias) : null,
    sinDatos: !reporte || reporte.totalPresentes + ausencias === 0,
    parametrosPeriodo: { periodo, desde, hasta },
    filasVisibles,
    busqueda,
    cambiarBusqueda: setBusqueda,
  };
}
