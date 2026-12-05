import { fechaEnZona, formatearDia, formatearFecha } from "@/lib/fecha";
import type { FiltroPeriodoValor } from "@/lib/reportes";
import type { FilaReporteGrupo } from "@/types/dominio";
import type { obtenerMiReportePersonal } from "@/lib/reportes";

/** Nota obligatoria en todo archivo exportado. */
export const NOTA_HORAS =
  "Las horas reconocidas son internas del grupo y no sustituyen la acreditación oficial de servicio social.";

export interface TotalesGrupo {
  presentes: number;
  ausentesSinMotivo: number;
  justificadas: number;
  tasa: number | null;
  minutosRegistrados: number;
  minutosReconocidos: number;
}

/** Lo que se ve en Reportes del grupo, tal cual esta filtrado en pantalla. */
export interface ExportGrupo {
  grupo: string;
  filtro: FiltroPeriodoValor;
  filas: FilaReporteGrupo[];
  totales: TotalesGrupo;
  mostrarHoras: boolean;
  /** Dias de las jornadas del grupo, para fijar el rango cuando el filtro es "Todo". */
  fechasJornadas: string[];
}

/** Lo que se ve en Mi reporte personal. */
export interface ExportPersonal {
  alcance: string;
  filtro: FiltroPeriodoValor;
  reporte: ReturnType<typeof obtenerMiReportePersonal>;
}

/** Rango real del archivo. Con "Todo" va desde la fecha mas antigua hasta hoy. */
export function rangoExportado(filtro: FiltroPeriodoValor, fechas: string[]) {
  const hoy = fechaEnZona();
  if (filtro.tipo !== "todo" && filtro.desdeDia && filtro.hastaDia) {
    return { desde: filtro.desdeDia, hasta: filtro.hastaDia };
  }
  const desde = fechas.length ? fechas.reduce((a, b) => (a < b ? a : b)) : hoy;
  return { desde, hasta: hoy };
}

export function describirPeriodo(filtro: FiltroPeriodoValor, rango: { desde: string; hasta: string }) {
  const texto = `${formatearDia(rango.desde)} al ${formatearDia(rango.hasta)}`;
  return filtro.tipo === "todo" ? `Todo el historial (${texto})` : texto;
}

/** Fecha y hora de generacion en El Salvador. */
export function selloGeneracion(): string {
  return `${formatearFecha(new Date(), {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })} (hora de El Salvador, UTC-6)`;
}

function slug(texto: string): string {
  return (
    texto
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "grupo"
  );
}

const compacta = (dia: string) => dia.replaceAll("-", "");

/** `reporte-<grupo>-<desde>-<hasta>` o `mi-reporte-<desde>-<hasta>`. */
export function nombreArchivo(
  rango: { desde: string; hasta: string },
  extension: "pdf" | "xlsx",
  grupo?: string,
): string {
  const base = grupo ? `reporte-${slug(grupo)}` : "mi-reporte";
  return `${base}-${compacta(rango.desde)}-${compacta(rango.hasta)}.${extension}`;
}

export function fechasPersonales(datos: ExportPersonal): string[] {
  return datos.reporte.registros.map((r) => fechaEnZona(r.jornada.inicio_en));
}

export const ETIQUETA_ESTADO = {
  presente: "Presente",
  justificada: "Justificada",
  ausente: "Ausente sin motivo",
} as const;
