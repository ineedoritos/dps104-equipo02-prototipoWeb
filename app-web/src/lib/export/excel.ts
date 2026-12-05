"use client";

import type { CellObject, WorkSheet } from "xlsx-js-style";

import {
  ETIQUETA_ESTADO,
  NOTA_HORAS,
  describirPeriodo,
  fechasPersonales,
  nombreArchivo,
  rangoExportado,
  selloGeneracion,
  type ExportGrupo,
  type ExportPersonal,
} from "@/lib/export/comun";
import { fechaEnZona } from "@/lib/fecha";

/** Celda con estilo (xlsx-js-style lee la propiedad `s`). */
type Celda = CellObject & { s?: Record<string, unknown> };
type Valor = string | number | null | Celda;

const BORDE = { style: "thin", color: { rgb: "D0D5DD" } };
const ESTILO_CABECERA = {
  font: { bold: true },
  fill: { fgColor: { rgb: "E8EEF7" } },
  border: { top: BORDE, bottom: BORDE, left: BORDE, right: BORDE },
  alignment: { vertical: "center", wrapText: true },
};
const NEGRITA = { font: { bold: true } };

const texto = (v: string, s?: Record<string, unknown>): Celda => ({ t: "s", v, s });
const entero = (v: number): Celda => ({ t: "n", v, z: "0" });
/** Horas como numero real (1.5 = 1 h 30 min) para poder sumarlas en Excel. */
const horas = (minutos: number | null): Celda | string =>
  minutos === null ? "—" : { t: "n", v: Math.round((minutos / 60) * 100) / 100, z: "0.00" };
/** Tasa como porcentaje real; sin datos se escribe "—" como pide la regla de calculo. */
const tasa = (valor: number | null): Celda | string =>
  valor === null ? "—" : { t: "n", v: valor / 100, z: "0.0%" };

async function cargarXlsx() {
  const modulo = await import("xlsx-js-style");
  return (modulo as unknown as { default?: typeof modulo }).default ?? modulo;
}

type Xlsx = Awaited<ReturnType<typeof cargarXlsx>>;

/** Hoja a partir de filas; la primera fila de `tabla` es la cabecera. */
function hoja(XLSX: Xlsx, filas: Valor[][], anchos: number[], filaCabecera?: number): WorkSheet {
  const conEstilo = filas.map((fila, i) =>
    i === filaCabecera
      ? fila.map((v) => (typeof v === "string" ? texto(v, ESTILO_CABECERA) : v))
      : fila,
  );
  const ws = XLSX.utils.aoa_to_sheet(conEstilo);
  ws["!cols"] = anchos.map((wch) => ({ wch }));
  return ws;
}

function metadatos(titulo: string, alcance: string, periodo: string): Valor[][] {
  return [
    [texto(titulo, { font: { bold: true, sz: 14 } })],
    [texto("Alcance", NEGRITA), alcance],
    [texto("Período", NEGRITA), periodo],
    [texto("Generado", NEGRITA), selloGeneracion()],
    [],
  ];
}

export async function exportarGrupoExcel(datos: ExportGrupo): Promise<void> {
  const XLSX = await cargarXlsx();
  const rango = rangoExportado(datos.filtro, datos.fechasJornadas);
  const periodo = describirPeriodo(datos.filtro, rango);
  const { totales, mostrarHoras } = datos;
  const libro = XLSX.utils.book_new();

  const resumen: Valor[][] = [
    ...metadatos("Reporte de participación", datos.grupo, periodo),
    [texto("Indicador", ESTILO_CABECERA), texto("Valor", ESTILO_CABECERA)],
    ["Tasa de asistencia", tasa(totales.tasa)],
    ["Presentes", entero(totales.presentes)],
    ["Ausentes sin motivo", entero(totales.ausentesSinMotivo)],
    ["Justificadas", entero(totales.justificadas)],
    ...(mostrarHoras
      ? [
          ["Horas registradas", horas(totales.minutosRegistrados)],
          ["Horas reconocidas", horas(totales.minutosReconocidos)],
        ]
      : []),
    [],
    [NOTA_HORAS],
  ];
  XLSX.utils.book_append_sheet(libro, hoja(XLSX, resumen, [28, 60]), "Resumen");

  const cabecera = ["Integrante", "Estado en el grupo", "Presentes", "Ausentes sin motivo", "Justificadas", "Tasa de asistencia"];
  if (mostrarHoras) cabecera.push("Horas registradas", "Horas reconocidas");
  const participacion: Valor[][] = [
    cabecera,
    ...datos.filas.map((f) => [
      f.nombre,
      f.activo_en_grupo ? "Activo" : "Anterior",
      entero(f.presentes),
      entero(f.ausentes_sin_motivo),
      entero(f.justificadas),
      tasa(f.tasa_asistencia),
      ...(mostrarHoras ? [horas(f.minutos_registrados), horas(f.minutos_reconocidos)] : []),
    ]),
    [
      texto("Totales del grupo", NEGRITA),
      "",
      entero(totales.presentes),
      entero(totales.ausentesSinMotivo),
      entero(totales.justificadas),
      tasa(totales.tasa),
      ...(mostrarHoras ? [horas(totales.minutosRegistrados), horas(totales.minutosReconocidos)] : []),
    ],
  ];
  XLSX.utils.book_append_sheet(
    libro,
    hoja(XLSX, participacion, [30, 16, 12, 18, 14, 16, 16, 16], 0),
    "Participacion",
  );

  const detalle: Valor[][] = [
    ["Integrante", "Fecha", "Jornada", "Tipo", "Horas registradas", "Horas reconocidas", "Motivo"],
  ];
  for (const f of datos.filas) {
    for (const m of f.motivos_justificadas) {
      detalle.push([f.nombre, m.fecha, m.jornada_titulo, "Ausencia justificada", "—", "—", m.motivo]);
    }
    for (const a of f.ajustes_horas) {
      detalle.push([f.nombre, a.fecha, a.jornada_titulo, "Ajuste de horas", horas(a.duracion_minutos), horas(a.minutos_reconocidos), a.motivo_ajuste]);
    }
  }
  if (detalle.length === 1) {
    detalle.push(["No hay ausencias justificadas ni ajustes de horas en este período."]);
  }
  XLSX.utils.book_append_sheet(
    libro,
    hoja(XLSX, detalle, [30, 12, 32, 22, 16, 16, 50], 0),
    "Justificadas_y_Ajustes",
  );

  XLSX.writeFile(libro, nombreArchivo(rango, "xlsx", datos.grupo));
}

export async function exportarPersonalExcel(datos: ExportPersonal): Promise<void> {
  const XLSX = await cargarXlsx();
  const { reporte } = datos;
  const rango = rangoExportado(datos.filtro, fechasPersonales(datos));
  const libro = XLSX.utils.book_new();

  const resumen: Valor[][] = [
    ...metadatos("Mi reporte personal", datos.alcance, describirPeriodo(datos.filtro, rango)),
    [texto("Indicador", ESTILO_CABECERA), texto("Valor", ESTILO_CABECERA)],
    ["Tasa de asistencia", tasa(reporte.tasa)],
    ["Presentes", entero(reporte.presentes)],
    ["Justificadas", entero(reporte.justificadas)],
    ["Ausentes sin motivo", entero(reporte.ausentesSinMotivo)],
    ...(reporte.mostrarHoras
      ? [
          ["Duración registrada (horas)", horas(reporte.duracionRegistrada)],
          ["Tiempo reconocido (horas)", horas(reporte.tiempoReconocido)],
          ["Tiempo pendiente (horas)", horas(reporte.tiempoPendiente)],
        ]
      : []),
    [],
    [NOTA_HORAS],
  ];
  XLSX.utils.book_append_sheet(libro, hoja(XLSX, resumen, [30, 60]), "Resumen_Personal");

  const cabecera = ["Fecha", "Grupo", "Jornada", "Cancelada", "Estado"];
  if (reporte.mostrarHoras) cabecera.push("Horas registradas", "Horas reconocidas");
  cabecera.push("Motivo de ausencia", "Motivo de ajuste");
  const detalle: Valor[][] = [
    cabecera,
    ...reporte.registros.map(({ asistencia, jornada, grupo, esGrupoAnterior }) => [
      fechaEnZona(jornada.inicio_en),
      esGrupoAnterior ? `${grupo.nombre} (anterior)` : grupo.nombre,
      jornada.titulo,
      jornada.cancelada ? "Sí, fuera de totales" : "No",
      ETIQUETA_ESTADO[asistencia.estado],
      ...(reporte.mostrarHoras
        ? [
            horas(asistencia.duracion_minutos),
            horas(asistencia.minutos_reconocidos ?? asistencia.duracion_minutos),
          ]
        : []),
      asistencia.motivo_ausencia ?? "",
      asistencia.motivo_ajuste ?? "",
    ]),
  ];
  XLSX.utils.book_append_sheet(
    libro,
    hoja(XLSX, detalle, [12, 28, 32, 18, 18, 16, 16, 36, 36], 0),
    "Detalle_Asistencias",
  );

  XLSX.writeFile(libro, nombreArchivo(rango, "xlsx"));
}
