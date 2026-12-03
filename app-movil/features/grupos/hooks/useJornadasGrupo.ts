import { useState } from 'react';

import { useGrupoQuery } from '@/features/grupos/consultas';
import { asistenciaDe } from '@/features/grupos/modelo';
import {
  clasificarJornada,
  textoMiRegistro,
  type ClaseJornada,
} from '@/features/jornadas/participacion';
import { useContextoGrupo } from '@/hooks/useContexto';
import { useRecargarAlEnfocar } from '@/hooks/useRecargarAlEnfocar';
import { derivarEstadoJornada } from '@/lib/estadoJornada';
import type { EstadoJornada, Jornada } from '@/types/dominio';

export interface ItemJornada {
  jornada: Jornada;
  estado: EstadoJornada;
  clase: ClaseJornada;
  /** Estado de mi registro (solo participante). */
  miRegistro?: string;
}

/**
 * Seccion Jornadas del grupo (04 responsable y 13 participante): jornadas
 * clasificadas en activas, proximas y pasadas, con busqueda por titulo.
 */
export function useJornadasGrupo() {
  const contexto = useContextoGrupo();
  const { grupoId, esResponsable, datos, sesion } = contexto;
  const consulta = useGrupoQuery(grupoId);
  useRecargarAlEnfocar(consulta.refetch);
  const [filtro, setFiltro] = useState<ClaseJornada>('activas');
  const [busqueda, setBusqueda] = useState('');

  const items: ItemJornada[] = [...(datos?.jornadas ?? [])]
    .sort((a, b) => a.inicio_en.localeCompare(b.inicio_en))
    .map((jornada) => {
      const estado = derivarEstadoJornada(jornada);
      return {
        jornada,
        estado,
        clase: clasificarJornada(jornada, estado),
        miRegistro: esResponsable
          ? undefined
          : textoMiRegistro(jornada, estado, asistenciaDe(datos, jornada.id, sesion?.id)),
      };
    });

  const porClase = (clase: ClaseJornada) => {
    const lista = items.filter((item) => item.clase === clase);
    // Las pasadas se leen de la mas reciente a la mas antigua.
    return clase === 'pasadas' ? [...lista].reverse() : lista;
  };

  const texto = busqueda.trim().toLocaleLowerCase('es');
  const filtradas = porClase(filtro).filter(
    (item) => !texto || item.jornada.titulo.toLocaleLowerCase('es').includes(texto),
  );

  return {
    ...contexto,
    consulta,
    total: items.length,
    activas: porClase('activas'),
    proximas: porClase('proximas'),
    pasadas: porClase('pasadas'),
    filtro,
    setFiltro,
    busqueda,
    setBusqueda,
    filtradas,
  };
}
