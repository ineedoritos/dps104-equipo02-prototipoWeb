import type { DatosGrupo } from '@/lib/servicios/datosGrupo';
import type { Grupo, RolGrupo } from '@/types/dominio';

/** Cambios que la interfaz muestra antes de que el servidor responda. Funciones puras. */

export function conAjustes(datos: DatosGrupo, cambios: Partial<Grupo>): DatosGrupo {
  return { ...datos, grupo: { ...datos.grupo, ...cambios } };
}

export function conRol(datos: DatosGrupo, usuarioId: string, rol: RolGrupo): DatosGrupo {
  return {
    ...datos,
    integrantes: datos.integrantes.map((i) => (i.usuario_id === usuarioId ? { ...i, rol } : i)),
  };
}

export function sinIntegrante(datos: DatosGrupo, usuarioId: string): DatosGrupo {
  const ahora = new Date().toISOString();
  return {
    ...datos,
    integrantes: datos.integrantes.map((i) => (i.usuario_id === usuarioId ? { ...i, retirado_en: ahora } : i)),
  };
}

export function conJornadaCancelada(datos: DatosGrupo, jornadaId: string): DatosGrupo {
  return {
    ...datos,
    jornadas: datos.jornadas.map((j) => (j.id === jornadaId ? { ...j, cancelada: true } : j)),
  };
}
