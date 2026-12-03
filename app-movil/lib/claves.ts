/** Claves del cache. Todo lo de un grupo cuelga de `grupo(id)`. */
export const claves = {
  misGrupos: ['mis-grupos'] as const,
  historial: ['historial'] as const,
  notificaciones: ['notificaciones'] as const,
  push: ['push'] as const,
  grupo: (grupoId: string) => ['grupo', grupoId] as const,
  reporte: (grupoId: string, desde: string | null, hasta: string | null) =>
    ['grupo', grupoId, 'reporte', desde, hasta] as const,
  fotos: (grupoId: string, jornadaId: string) => ['grupo', grupoId, 'fotos', jornadaId] as const,
  solicitudes: (grupoId: string, jornadaId: string) => ['grupo', grupoId, 'solicitudes', jornadaId] as const,
  codigoQR: (grupoId: string, jornadaId: string) => ['grupo', grupoId, 'qr', jornadaId] as const,
};
