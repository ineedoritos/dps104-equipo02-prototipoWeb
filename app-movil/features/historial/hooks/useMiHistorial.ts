import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useConsulta } from '@/hooks/useConsulta';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useSesionRequerida } from '@/hooks/useSesionRequerida';
import { formatearDia } from '@/lib/fecha';
import { capitalizar } from '@/lib/formato';
import { obtenerMiHistorial, obtenerMisGruposParaHistorial } from '@/lib/gruposStore';
import { reflejarHistorial } from '@/lib/puenteMock';
import { obtenerDatosHistorial } from '@/lib/servicios/historial';
import type { RegistroHistorial } from '@/types/dominio';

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
  const sesion = useSesionRequerida();
  const consulta = useConsulta(async () => {
    const datos = await obtenerDatosHistorial();
    reflejarHistorial(datos);
    return datos;
  }, [sesion?.id]);
  const { grupoId } = useLocalSearchParams<{ grupoId?: string }>();
  const grupoParam = typeof grupoId === 'string' && grupoId ? grupoId : undefined;

  // Si llega un grupo nuevo por la ruta, el filtro lo adopta.
  const [ultimoParam, setUltimoParam] = useState(grupoParam);
  const [filtroGrupo, setFiltroGrupo] = useState(grupoParam);
  if (grupoParam !== ultimoParam) {
    setUltimoParam(grupoParam);
    setFiltroGrupo(grupoParam);
  }

  const { grupos, resumen } = useDatosStore(() => ({
    grupos: obtenerMisGruposParaHistorial(),
    resumen: obtenerMiHistorial(filtroGrupo),
  }));

  return {
    consulta,
    grupos,
    resumen,
    filtroGrupo,
    setFiltroGrupo,
    filas: agruparPorMes(resumen.registros),
  };
}
