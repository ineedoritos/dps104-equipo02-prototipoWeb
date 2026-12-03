import dayjs from 'dayjs';

import { derivarEstadoJornada } from '@/lib/estadoJornada';
import { aISOConOffset, fechaEnZona, fechaHoraEnZona, horaEnZona } from '@/lib/fecha';
import { estadoGrupos, guardarEstadoGrupos, store } from '@/lib/store';
import { crearNotificacion } from '@/lib/notificacionesStore';
import { distanciaMetros, type LecturaUbicacion } from '@/lib/ubicacion';
import {
  ErrorDominio,
  type Asistencia,
  type CodigoQR,
  type EstadoAsistencia,
  type EstadoJornada,
  type FilaReporteGrupo,
  type Grupo,
  type IntegranteConUsuario,
  type IntegranteGrupo,
  type Jornada,
  type ModalidadAsistencia,
  type ModoFotos,
  type OrigenUbicacion,
  type RegistroHistorial,
  type ResultadoRegistroQR,
  type ResumenGrupoUsuario,
  type ResumenMiHistorial,
  type ResumenReporteGrupo,
  type RolGrupo,
  type UsuarioCuenta,
} from '@/types/dominio';

export const suscribirStore = store.subscribe;

export function obtenerSesionActual(): UsuarioCuenta | null {
  const { sesionActual } = estadoGrupos();
  return sesionActual;
}

/** Se movio a `lib/estadoJornada.ts`; se reexporta mientras el mock lo use. */
export { derivarEstadoJornada };


export function obtenerGrupoPorId(grupoId: string): Grupo | undefined {
  const { grupos } = estadoGrupos();
  return grupos.find((g) => g.id === grupoId);
}

export function obtenerMiRolEnGrupo(grupoId: string): RolGrupo | null {
  const { integrantes, sesionActual } = estadoGrupos();
  if (!sesionActual) {
    return null;
  }
  const membresia = integrantes.find(
    (i) => i.grupo_id === grupoId && i.usuario_id === sesionActual?.id && i.retirado_en === null,
  );
  return membresia?.rol ?? null;
}

export function obtenerIntegrantesActivos(grupoId: string): IntegranteConUsuario[] {
  const { usuarios, integrantes } = estadoGrupos();
  return integrantes
    .filter((i) => i.grupo_id === grupoId && i.retirado_en === null)
    .map((i) => {
      const usuario = usuarios.find((u) => u.id === i.usuario_id);
      if (!usuario) {
        return null;
      }
      return { ...i, usuario };
    })
    .filter((item): item is IntegranteConUsuario => item !== null)
    .sort((a, b) => {
      if (a.rol !== b.rol) {
        return a.rol === 'responsable' ? -1 : 1;
      }
      return a.usuario.nombre.localeCompare(b.usuario.nombre);
    });
}

export function obtenerJornadaPorId(jornadaId: string): Jornada | undefined {
  const { jornadas } = estadoGrupos();
  return jornadas.find((j) => j.id === jornadaId);
}

export function obtenerAsistenciasDeJornada(jornadaId: string): Asistencia[] {
  const { asistencias } = estadoGrupos();
  return asistencias.filter((a) => a.jornada_id === jornadaId);
}

