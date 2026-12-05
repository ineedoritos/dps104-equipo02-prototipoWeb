import { rutas } from '@/lib/rutas';

/** Opciones visibles en el encabezado del grupo. */
export const SECCIONES_GRUPO = [
  { valor: 'jornadas', etiqueta: 'Jornadas', icono: 'calendario' },
  { valor: 'integrantes', etiqueta: 'Integrantes', icono: 'gente' },
  { valor: 'reportes', etiqueta: 'Reportes', icono: 'reportes' },
] as const;

export type SeccionGrupo = (typeof SECCIONES_GRUPO)[number]['valor'];

/** Las secciones usan rutas distintas, pero comparten un mismo encabezado. */
export function seccionDesdeRuta(pathname: string): SeccionGrupo {
  if (pathname.endsWith('/integrantes')) return 'integrantes';
  if (pathname.endsWith('/reportes')) return 'reportes';
  return 'jornadas';
}

export function rutaDeSeccion(grupoId: string, seccion: SeccionGrupo) {
  switch (seccion) {
    case 'integrantes':
      return rutas.integrantes(grupoId);
    case 'reportes':
      return rutas.reportes(grupoId);
    case 'jornadas':
      return rutas.grupo(grupoId);
  }
}
