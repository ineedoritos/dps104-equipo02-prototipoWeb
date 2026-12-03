import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useHistorialQuery } from '@/features/historial/consultas';
import { gruposDeHistorial, resumirHistorial } from '@/features/historial/modelo';
import { useSesionRequerida } from '@/hooks/useSesionRequerida';
import { formatearDia } from '@/lib/fecha';
import { capitalizar } from '@/lib/formato';
import type { DatosHistorial } from '@/lib/servicios/historial';
import type { RegistroHistorial } from '@/types/dominio';

const SIN_DATOS: DatosHistorial = { membresias: [], grupos: [], jornadas: [], asistencias: [] };

export type FilaHistorial =
  | { tipo: 'mes'; clave: string; titulo: string }
  | { tipo: 'registro'; clave: string; item: RegistroHistorial };

/** Intercala un encabezado por mes entre los registros (ya vienen del mas reciente al mas antiguo). */
function agruparPorMes(registros: RegistroHistorial[]): FilaHistorial[] {
  const filas: FilaHistorial[] = [];
  let mesActual = '';
  for (const item of registros) {
    const fecha = item.jornada.inicio_en.slice(0, 10);
    const mes = fecha.slice(0, 7);
    if (mes !== mesActual) {
      mesActual = mes;
      filas.push({ tipo: 'mes', clave: mes, titulo: capitalizar(formatearDia(fecha, { month: 'long', year: 'numeric' })) });
    }
    filas.push({ tipo: 'registro', clave: item.asistencia.id, item });
  }
  return filas;
}

/**
 * Mi historial (16): registros propios, incluso de grupos anteriores, con
 * filtro por grupo. Acepta `grupoId` al llegar desde un grupo.
 */
export function useMiHistorial() {
  useSesionRequerida();
  const consulta = useHistorialQuery();
  const { grupoId } = useLocalSearchParams<{ grupoId?: string }>();
  const grupoParam = typeof grupoId === 'string' && grupoId ? grupoId : undefined;

  // Si llega un grupo nuevo por la ruta, el filtro lo adopta.
  const [ultimoParam, setUltimoParam] = useState(grupoParam);
  const [filtroGrupo, setFiltroGrupo] = useState(grupoParam);
  if (grupoParam !== ultimoParam) {
    setUltimoParam(grupoParam);
    setFiltroGrupo(grupoParam);
  }

  const datos = consulta.data ?? SIN_DATOS;
  const grupos = gruposDeHistorial(datos);
  const resumen = resumirHistorial(datos, filtroGrupo);

  return {
    consulta,
    grupos,
    resumen,
    filtroGrupo,
    setFiltroGrupo,
    filas: agruparPorMes(resumen.registros),
  };
}
