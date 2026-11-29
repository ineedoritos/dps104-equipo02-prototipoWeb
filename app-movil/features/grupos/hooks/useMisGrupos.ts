import { useDatosStore } from '@/hooks/useDatosStore';
import { useSesionRequerida } from '@/hooks/useSesionRequerida';
import { derivarEstadoJornada, obtenerJornadasDeGrupo, obtenerMisGrupos } from '@/lib/gruposStore';
import type { Grupo, Jornada, ResumenGrupoUsuario } from '@/types/dominio';

export interface JornadaEnCurso {
  jornada: Jornada;
  grupo: Grupo;
}

/** Datos de Mis grupos (02): membresias activas y jornadas en curso de esos grupos. */
export function useMisGrupos(): { grupos: ResumenGrupoUsuario[]; enCurso: JornadaEnCurso[] } {
  useSesionRequerida();
  return useDatosStore(() => {
    const grupos = obtenerMisGrupos();
    const enCurso = grupos.flatMap(({ grupo }) =>
      obtenerJornadasDeGrupo(grupo.id)
        .filter((jornada) => derivarEstadoJornada(jornada) === 'en_curso')
        .map((jornada) => ({ jornada, grupo })),
    );
    return { grupos, enCurso };
  });
}
