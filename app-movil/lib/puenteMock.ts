import type { DatosGrupo } from '@/lib/servicios/datosGrupo';
import { estadoGrupos, guardarEstadoGrupos } from '@/lib/store';
import type { Grupo, Jornada } from '@/types/dominio';

/**
 * Temporal (ADR-007): copia al mock los datos reales para que las pantallas
 * que aun no se migran no mezclen datos de prueba ni respondan "sin acceso".
 * Se borra cuando ninguna pantalla lea el mock.
 */
export function reflejarDatosDeGrupo(grupoId: string, datos: DatosGrupo | null): void {
  const estado = estadoGrupos();
  const idsJornadas = new Set(
    estado.jornadas.filter((j) => j.grupo_id === grupoId).map((j) => j.id),
  );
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

/** Refleja de inmediato un grupo recien guardado. */
export function reflejarGrupo(grupo: Grupo): void {
  const { grupos } = estadoGrupos();
  guardarEstadoGrupos({ grupos: grupos.map((g) => (g.id === grupo.id ? grupo : g)) });
}

/** Refleja de inmediato una jornada creada, editada o cancelada. */
export function reflejarJornada(jornada: Jornada): void {
  const { jornadas } = estadoGrupos();
  guardarEstadoGrupos({ jornadas: [...jornadas.filter((j) => j.id !== jornada.id), jornada] });
}
