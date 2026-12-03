import { useMisGruposQuery } from '@/features/grupos/consultas';
import { useSesionRequerida } from '@/hooks/useSesionRequerida';

export type { MisGrupos } from '@/lib/servicios/grupos';

/** Datos de Mis grupos (02): membresias activas y jornadas en curso de esos grupos. */
export function useMisGrupos() {
  useSesionRequerida();
  return useMisGruposQuery();
}
