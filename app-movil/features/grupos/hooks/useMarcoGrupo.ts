import { usePathname, useRouter } from 'expo-router';

import { useGrupoQuery } from '@/features/grupos/consultas';
import { useCambioSeccion } from '@/features/grupos/hooks/useCambioSeccion';
import { rutaDeSeccion, seccionDesdeRuta } from '@/features/grupos/secciones';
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

  const cambio = useCambioSeccion({
    seccionActual: seccionDesdeRuta(pathname),
    // replace evita que Atras recorra cada seccion del grupo.
    alCambiar: (destino) => router.replace(rutaDeSeccion(grupoId, destino)),
  });

  return {
    grupoId,
    consulta,
    grupo: consulta.data?.grupo,
    rol: consulta.data?.rol ?? null,
    seccion: cambio.seccionVisible,
    cargandoSeccion: cambio.seccionPendiente,
    cambiarSeccion: cambio.cambiarSeccion,
    abrirConfiguracion: () => router.push(rutas.configuracion(grupoId)),
    volver,
  };
}
