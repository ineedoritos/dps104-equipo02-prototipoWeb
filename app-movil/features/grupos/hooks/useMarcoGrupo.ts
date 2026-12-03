import { usePathname, useRouter } from 'expo-router';

import type { SeccionGrupo } from '@/features/grupos/components/EncabezadoGrupo';
import { useDatosDeGrupo } from '@/features/grupos/hooks/useDatosDeGrupo';
import { useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { rutas } from '@/lib/rutas';

/**
 * Marco del GrupoStack: grupo y rol reales (HU02), seccion activa y cambio de
 * seccion sin apilar. Las secciones internas leen el mock, que se alimenta
 * con los datos reales mientras dura la migracion (ADR-007).
 */
export function useMarcoGrupo() {
  const router = useRouter();
  const pathname = usePathname();
  const grupoId = useParametro('grupoId');
  const consulta = useDatosDeGrupo(grupoId);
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
    grupo: consulta.datos?.grupo,
    rol: consulta.datos?.rol ?? null,
    seccion,
    cambiarSeccion,
    volver,
  };
}
