import { useConsulta } from '@/hooks/useConsulta';
import { reflejarDatosDeGrupo } from '@/lib/puenteMock';
import { obtenerDatosDeGrupo } from '@/lib/servicios/datosGrupo';

/** Consulta los datos reales del grupo al enfocar la pantalla (HU02, HU06). */
export function useDatosDeGrupo(grupoId: string) {
  return useConsulta(
    async () => {
      const datos = await obtenerDatosDeGrupo(grupoId);
      reflejarDatosDeGrupo(grupoId, datos);
      return datos;
    },
    [grupoId],
    { esVacio: (datos) => datos === null },
  );
}
