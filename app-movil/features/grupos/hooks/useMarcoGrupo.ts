import { usePathname, useRouter } from 'expo-router';

import { useGrupoQuery } from '@/features/grupos/consultas';
import type { SeccionGrupo } from '@/features/grupos/components/EncabezadoGrupo';
import { useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { rutas } from '@/lib/rutas';

/** Marco del GrupoStack: seccion activa y cambio de seccion sin apilar. */
export function useMarcoGrupo() {
  const router = useRouter();
  const pathname = usePathname();
  const grupoId = useParametro('grupoId');
  const consulta = useGrupoQuery(grupoId);
  const volver = useVolver(rutas.misGrupos);

  const seccion: SeccionGrupo = pathname.endsWith('/integrantes')
    ? 'integrantes'
    : pathname.endsWith('/reportes')
      ? 'reportes'
      : 'jornadas';

  const cambiarSeccion = (destino: SeccionGrupo) => {
    if (destino === seccion) return;
    // replace: las secciones son pestañas; "atras" sale del grupo, no recorre secciones.
    router.replace(
      destino === 'integrantes'
        ? rutas.integrantes(grupoId)
        : destino === 'reportes'
          ? rutas.reportes(grupoId)
          : rutas.grupo(grupoId),
    );
  };

  return {
    grupoId,
    consulta,
    grupo: consulta.data?.grupo,
    rol: consulta.data?.rol ?? null,
    seccion,
    cambiarSeccion,
    volver,
  };
}
