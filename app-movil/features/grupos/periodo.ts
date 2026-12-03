import dayjs from 'dayjs';

import { fechaEnZona } from '@/lib/fecha';

export type PeriodoReporte = '7d' | 'mes' | 'todo' | 'personalizado';

/** Fechas (YYYY-MM-DD, zona El Salvador) que abarca un periodo de reporte; null = sin limite. */
export function rangoDePeriodo(filtro: { periodo: PeriodoReporte; desde?: string; hasta?: string }): {
  fechaDesde: string | null;
  fechaHasta: string | null;
} {
  const hoy = fechaEnZona();
  switch (filtro.periodo) {
    case '7d':
      return { fechaDesde: dayjs(hoy).subtract(6, 'day').format('YYYY-MM-DD'), fechaHasta: hoy };
    case 'mes':
      return { fechaDesde: `${hoy.slice(0, 7)}-01`, fechaHasta: hoy };
    case 'personalizado':
      return { fechaDesde: filtro.desde?.trim() || null, fechaHasta: filtro.hasta?.trim() || null };
    case 'todo':
      return { fechaDesde: null, fechaHasta: null };
  }
}
