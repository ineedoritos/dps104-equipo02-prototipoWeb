import { usePathname, useRouter } from 'expo-router';

import type { SeccionGrupo } from '@/features/grupos/components/EncabezadoGrupo';
import { useConsulta } from '@/hooks/useConsulta';
import { useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { reflejarGrupoEnMock } from '@/lib/puenteMock';
import { rutas } from '@/lib/rutas';
import { obtenerGrupoConRol } from '@/lib/servicios/grupos';

/**
 * Marco del GrupoStack: grupo y rol reales (HU02), seccion activa y cambio de
 * seccion sin apilar. Las secciones internas aun leen el mock hasta que su
 * historia las migre (ADR-007).
 */
export function useMarcoGrupo() {
  const router = useRouter();
  const pathname = usePathname();
  const grupoId = useParametro('grupoId');
  const consulta = useConsulta(
    async () => {
      const datos = await obtenerGrupoConRol(grupoId);
      reflejarGrupoEnMock(grupoId, datos);
      return datos;
    },
    [grupoId],
    { esVacio: (datos) => datos === null },
  );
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
