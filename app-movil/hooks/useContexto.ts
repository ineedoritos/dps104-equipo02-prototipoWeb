import { useLocalSearchParams } from 'expo-router';

import { type FuenteDatos, useDatosStore } from '@/hooks/useDatosStore';
import {
  derivarEstadoJornada,
  obtenerGrupoPorId,
  obtenerJornadaPorId,
  obtenerMiRolEnGrupo,
  obtenerSesionActual,
} from '@/lib/gruposStore';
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
}

/** Contexto del GrupoStack: el grupo de la ruta y el rol de la sesion en el. */
export function useContextoGrupo(fuentes?: readonly FuenteDatos[]): ContextoGrupo {
  const grupoId = useParametro('grupoId');
  return useDatosStore(() => {
    const rol = grupoId ? obtenerMiRolEnGrupo(grupoId) : null;
    return {
      grupoId,
      sesion: obtenerSesionActual(),
      grupo: grupoId ? obtenerGrupoPorId(grupoId) : undefined,
      rol,
      esResponsable: rol === 'responsable',
    };
  }, fuentes);
}

export interface ContextoJornada extends ContextoGrupo {
  jornadaId: string;
  jornada: Jornada | undefined;
  estado: EstadoJornada | null;
}

/** Contexto del JornadaStack: grupo, jornada y estado derivado de su horario. */
export function useContextoJornada(fuentes?: readonly FuenteDatos[]): ContextoJornada {
  const grupoId = useParametro('grupoId');
  const jornadaId = useParametro('jornadaId');
  return useDatosStore(() => {
    const rol = grupoId ? obtenerMiRolEnGrupo(grupoId) : null;
    const jornada = jornadaId ? obtenerJornadaPorId(jornadaId) : undefined;
    return {
      grupoId,
      jornadaId,
      sesion: obtenerSesionActual(),
      grupo: grupoId ? obtenerGrupoPorId(grupoId) : undefined,
      rol,
      esResponsable: rol === 'responsable',
      jornada,
      estado: jornada ? derivarEstadoJornada(jornada) : null,
    };
  }, fuentes);
}
