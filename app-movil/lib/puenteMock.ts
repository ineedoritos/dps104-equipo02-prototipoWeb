import type { DatosGrupo } from '@/lib/servicios/datosGrupo';
import { estadoGrupos, guardarEstadoGrupos } from '@/lib/store';

/**
 * Temporal (ADR-008): fotos, revisiones y notificaciones todavia usan el mock,
 * y este necesita conocer el grupo real. Solo lo llama `useGrupoQuery`.
 * Se borra junto con esos tres stores (issues #93, #96 y #97).
 */
export function reflejarDatosDeGrupo(grupoId: string, datos: DatosGrupo | null): void {
  const estado = estadoGrupos();
  const idsJornadas = new Set(estado.jornadas.filter((j) => j.grupo_id === grupoId).map((j) => j.id));
  const usuarios = new Map(estado.usuarios.map((u) => [u.id, u]));
  datos?.integrantes.forEach(({ usuario }) => usuarios.set(usuario.id, usuario));

  guardarEstadoGrupos({
    usuarios: [...usuarios.values()],
    grupos: [...estado.grupos.filter((g) => g.id !== grupoId), ...(datos ? [datos.grupo] : [])],
    integrantes: [
      ...estado.integrantes.filter((i) => i.grupo_id !== grupoId),
      ...(datos?.integrantes.map(({ usuario: _usuario, ...fila }) => fila) ?? []),
    ],
    jornadas: [...estado.jornadas.filter((j) => j.grupo_id !== grupoId), ...(datos?.jornadas ?? [])],
    asistencias: [
      ...estado.asistencias.filter((a) => !idsJornadas.has(a.jornada_id)),
      ...(datos?.asistencias ?? []),
    ],
  });
}
