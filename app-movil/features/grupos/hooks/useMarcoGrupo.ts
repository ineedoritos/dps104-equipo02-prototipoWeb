import { usePathname, useRouter } from 'expo-router';

import type { SeccionGrupo } from '@/features/grupos/components/EncabezadoGrupo';
import { useContextoGrupo } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { rutas } from '@/lib/rutas';

/** Marco del GrupoStack: contexto, seccion activa y cambio de seccion sin apilar. */
export function useMarcoGrupo() {
  const router = useRouter();
  const pathname = usePathname();
  const contexto = useContextoGrupo();
  const volver = useVolver(rutas.misGrupos);

  const seccion: SeccionGrupo = pathname.endsWith('/integrantes')
    ? 'integrantes'
    : pathname.endsWith('/reportes')
      ? 'reportes'
      : 'jornadas';

  const cambiarSeccion = (destino: SeccionGrupo) => {
    if (destino === seccion) return;
    const { grupoId } = contexto;
    // replace: las secciones son pestañas; "atras" sale del grupo, no recorre secciones.
    router.replace(
      destino === 'integrantes'
        ? rutas.integrantes(grupoId)
        : destino === 'reportes'
          ? rutas.reportes(grupoId)
          : rutas.grupo(grupoId),
    );
  };

  return { ...contexto, seccion, cambiarSeccion, volver };
}
