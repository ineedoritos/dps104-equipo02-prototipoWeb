import { obtenerDatosDeGrupo, type DatosGrupo } from '@/lib/servicios/datosGrupo';
import type { DatosHistorial } from '@/lib/servicios/historial';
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

/** Vuelve a leer el grupo despues de una escritura. */
export async function sincronizarGrupo(grupoId: string): Promise<void> {
  reflejarDatosDeGrupo(grupoId, await obtenerDatosDeGrupo(grupoId));
}

/** Copia mi historial real (HU14), incluidos los grupos de los que ya sali. */
export function reflejarHistorial(datos: DatosHistorial): void {
  const estado = estadoGrupos();
  const yo = estado.sesionActual?.id;
  if (!yo) return;
  const unir = <T extends { id: string }>(previos: T[], nuevos: T[]) => [
    ...new Map([...previos, ...nuevos].map((item) => [item.id, item])).values(),
  ];
  guardarEstadoGrupos({
    grupos: unir(estado.grupos, datos.grupos),
    jornadas: unir(estado.jornadas, datos.jornadas),
    integrantes: [...estado.integrantes.filter((i) => i.usuario_id !== yo), ...datos.membresias],
    asistencias: [...estado.asistencias.filter((a) => a.participante_id !== yo), ...datos.asistencias],
  });
}
