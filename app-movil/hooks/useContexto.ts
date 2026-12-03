import { useLocalSearchParams } from 'expo-router';

import { useGrupoQuery } from '@/features/grupos/consultas';
import { useSesion } from '@/hooks/useSesion';
import { derivarEstadoJornada } from '@/lib/estadoJornada';
import type { DatosGrupo } from '@/lib/servicios/datosGrupo';
import type { EstadoJornada, Grupo, Jornada, RolGrupo, UsuarioCuenta } from '@/types/dominio';

/** Lee un parametro de ruta como texto (expo-router puede entregar un arreglo). */
export function useParametro(nombre: string): string {
  const params = useLocalSearchParams();
  const valor = params[nombre];
  return Array.isArray(valor) ? (valor[0] ?? '') : (valor ?? '');
}

export interface ContextoGrupo {
  grupoId: string;
  sesion: UsuarioCuenta | null;
  grupo: Grupo | undefined;
  rol: RolGrupo | null;
  esResponsable: boolean;
  /** Todo lo cargado del grupo; el layout del grupo garantiza que ya llego. */
  datos: DatosGrupo | null;
}

/** Contexto del GrupoStack: el grupo de la ruta y mi rol en el. */
export function useContextoGrupo(): ContextoGrupo {
  const grupoId = useParametro('grupoId');
  const sesion = useSesion();
  const datos = useGrupoQuery(grupoId).data ?? null;
  const rol = datos?.rol ?? null;
  return { grupoId, sesion, datos, grupo: datos?.grupo, rol, esResponsable: rol === 'responsable' };
}

export interface ContextoJornada extends ContextoGrupo {
  jornadaId: string;
  jornada: Jornada | undefined;
  estado: EstadoJornada | null;
}

/** Contexto del JornadaStack: grupo, jornada y estado derivado de su horario. */
export function useContextoJornada(): ContextoJornada {
  const contexto = useContextoGrupo();
  const jornadaId = useParametro('jornadaId');
  const jornada = contexto.datos?.jornadas.find((j) => j.id === jornadaId);
  return { ...contexto, jornadaId, jornada, estado: jornada ? derivarEstadoJornada(jornada) : null };
}
