import { formatearDia, formatearDuracion, horaEnZona } from '@/lib/fecha';
import type { Jornada, OrigenFoto } from '@/types/dominio';

/** "08:00" en la zona de El Salvador; "—" si no hay marca. */
export function horaCorta(iso: string | null | undefined): string {
  return iso ? horaEnZona(iso).slice(0, 5) : '—';
}

/** "08:00 – 12:00" */
export function rangoHorario(jornada: Pick<Jornada, 'inicio_en' | 'fin_en'>): string {
  return `${horaCorta(jornada.inicio_en)} – ${horaCorta(jornada.fin_en)}`;
}

export function etiquetaOrigenFoto(origen: OrigenFoto): string {
  return origen === 'camara' ? 'Tomada con cámara' : 'Elegida de galería';
}

/** "sáb 27 nov" */
export function fechaCorta(iso: string): string {
  return formatearDia(iso.slice(0, 10), { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "sábado, 27 de noviembre" */
export function fechaLarga(iso: string): string {
  return formatearDia(iso.slice(0, 10), { weekday: 'long', day: 'numeric', month: 'long' });
}

/** "1 integrante" / "3 integrantes" */
export function plural(cantidad: number, singular: string, pluralTexto = `${singular}s`): string {
  return `${cantidad} ${cantidad === 1 ? singular : pluralTexto}`;
}

/** "3 h 30 min"; "0 h" si no hay minutos. */
export function horas(minutos: number | null | undefined): string {
  return formatearDuracion(minutos ?? 0);
}

/** Primera letra en mayuscula (los meses de Intl vienen en minuscula). */
export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
