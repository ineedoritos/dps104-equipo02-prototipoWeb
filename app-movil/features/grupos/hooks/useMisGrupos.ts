import { useConsulta } from '@/hooks/useConsulta';
import { useSesionRequerida } from '@/hooks/useSesionRequerida';
import { obtenerMisGrupos } from '@/lib/servicios/grupos';

export type { MisGrupos } from '@/lib/servicios/grupos';

/** Datos de Mis grupos (02): membresias activas y jornadas en curso de esos grupos. */
export function useMisGrupos() {
  const sesion = useSesionRequerida();
  // La consulta depende de la sesion: al cambiar de cuenta se vuelve a pedir.
  return useConsulta(obtenerMisGrupos, [sesion?.id], { esVacio: (d) => d.grupos.length === 0 });
}
