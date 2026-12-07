import type { Href } from 'expo-router';

/**
 * Mapa de navegacion de la app (T Fase 2, tablas 32 y 33).
 *
 * RootStack
 * ├── AuthStack ............ /(auth)/login · /(auth)/registro
 * ├── MainTabs ............. / (Mis grupos) · /historial · /cuenta
 * ├── Notificaciones ....... /notificaciones
 * ├── Crear grupo .......... /grupos/crear
 * └── GrupoStack (grupoId)
 *     ├── Secciones ........ Jornadas · Integrantes · Reportes
 *     ├── Configuracion, Gestion de integrante, Reporte de integrante, Mi reporte
 *     ├── Crear / editar jornada
 *     └── JornadaStack (jornadaId)
 *         └── Detalle · Asistencia · Ficha · QR · Escaner · Mi registro · Revisiones · Evidencias
 *
 * Las pantallas navegan solo con estas funciones: los identificadores viajan
 * por la ruta y la sesion nunca se pasa como parametro.
 */

type IdsJornada = { grupoId: string; jornadaId: string };

export type PeriodoParam = { periodo: string; desde?: string; hasta?: string };

export const rutas = {
  login: '/(auth)/login' as Href,
  registro: '/(auth)/registro' as Href,
  misGrupos: '/(tabs)' as Href,
  cuenta: '/(tabs)/cuenta' as Href,
  notificaciones: '/notificaciones' as Href,
  crearGrupo: '/grupos/crear' as Href,

  historial: (grupoId?: string): Href =>
    (grupoId ? { pathname: '/(tabs)/historial', params: { grupoId } } : '/(tabs)/historial') as Href,

  grupo: (grupoId: string): Href => ({ pathname: '/grupos/[grupoId]', params: { grupoId } }) as Href,
  integrantes: (grupoId: string): Href =>
    ({ pathname: '/grupos/[grupoId]/integrantes', params: { grupoId } }) as Href,
  reportes: (grupoId: string): Href =>
    ({ pathname: '/grupos/[grupoId]/reportes', params: { grupoId } }) as Href,
  configuracion: (grupoId: string): Href =>
    ({ pathname: '/grupos/[grupoId]/configuracion', params: { grupoId } }) as Href,
  gestionIntegrante: (grupoId: string, integranteId: string): Href =>
    ({
      pathname: '/grupos/[grupoId]/integrantes/[integranteId]',
      params: { grupoId, integranteId },
    }) as Href,
  reporteIntegrante: (grupoId: string, participanteId: string, periodo: PeriodoParam): Href =>
    ({
      pathname: '/grupos/[grupoId]/reportes/[participanteId]',
      params: { grupoId, participanteId, ...periodo },
    }) as Href,
  miReporte: (grupoId: string): Href =>
    ({ pathname: '/grupos/[grupoId]/mi-reporte', params: { grupoId } }) as Href,

  crearJornada: (grupoId: string): Href =>
    ({ pathname: '/grupos/[grupoId]/jornadas/crear', params: { grupoId } }) as Href,
  editarJornada: ({ grupoId, jornadaId }: IdsJornada): Href =>
    ({ pathname: '/grupos/[grupoId]/jornadas/crear', params: { grupoId, jornadaId } }) as Href,

  jornada: ({ grupoId, jornadaId }: IdsJornada): Href =>
    ({ pathname: '/grupos/[grupoId]/jornadas/[jornadaId]', params: { grupoId, jornadaId } }) as Href,
  /**
   * Con `revision`, la lista se abre enfocada en la persona que pidio la
   * revision (sus ids viajan en la ruta para filtrar sin esperar otra consulta).
   */
  asistencia: (
    { grupoId, jornadaId }: IdsJornada,
    revision?: { solicitudId: string; participanteId: string },
  ): Href =>
    ({
      pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/asistencia',
      params: { grupoId, jornadaId, ...revision },
    }) as Href,
  fichaParticipante: ({ grupoId, jornadaId }: IdsJornada, participanteId: string): Href =>
    ({
      pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/ajustar-horas',
      params: { grupoId, jornadaId, participanteId },
    }) as Href,
  mostrarQR: ({ grupoId, jornadaId }: IdsJornada): Href =>
    ({
      pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/mostrar-qr',
      params: { grupoId, jornadaId },
    }) as Href,
  escanearQR: ({ grupoId, jornadaId }: IdsJornada): Href =>
    ({
      pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/escanear-qr',
      params: { grupoId, jornadaId },
    }) as Href,
  confirmacionQR: (
    { grupoId, jornadaId }: IdsJornada,
    datos: { tipo: string; horaTexto: string; duracionMinutos: string },
  ): Href =>
    ({
      pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/confirmacion-qr',
      params: { grupoId, jornadaId, ...datos },
    }) as Href,
  miRegistro: ({ grupoId, jornadaId }: IdsJornada): Href =>
    ({
      pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/mi-registro',
      params: { grupoId, jornadaId },
    }) as Href,
  revisiones: ({ grupoId, jornadaId }: IdsJornada): Href =>
    ({
      pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/revisiones',
      params: { grupoId, jornadaId },
    }) as Href,
  evidencias: ({ grupoId, jornadaId }: IdsJornada): Href =>
    ({
      pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/evidencias',
      params: { grupoId, jornadaId },
    }) as Href,
};
