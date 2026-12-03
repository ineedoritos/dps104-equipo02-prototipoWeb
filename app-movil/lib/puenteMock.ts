import type { GrupoConRol } from '@/lib/servicios/grupos';
import { estadoGrupos, guardarEstadoGrupos } from '@/lib/store';

/**
 * Temporal (ADR-007): copia al mock el grupo real y mi rol, para que las
 * pantallas internas que aun no se migran no respondan "sin acceso".
 * Se borra cuando ninguna pantalla use `useContextoGrupo` sobre el mock.
 */
export function reflejarGrupoEnMock(grupoId: string, datos: GrupoConRol | null): void {
  const { grupos, integrantes, sesionActual } = estadoGrupos();
  if (!sesionActual) return;

  const otrosGrupos = grupos.filter((g) => g.id !== grupoId);
  const otrosIntegrantes = integrantes.filter(
    (i) => !(i.grupo_id === grupoId && i.usuario_id === sesionActual.id),
  );

  guardarEstadoGrupos({
    grupos: datos ? [...otrosGrupos, datos.grupo] : otrosGrupos,
    integrantes: datos?.rol
      ? [
          ...otrosIntegrantes,
          {
            id: `puente-${grupoId}`,
            grupo_id: grupoId,
            usuario_id: sesionActual.id,
            rol: datos.rol,
            unido_en: datos.grupo.creado_en,
            retirado_en: null,
          },
        ]
      : otrosIntegrantes,
  });
}
