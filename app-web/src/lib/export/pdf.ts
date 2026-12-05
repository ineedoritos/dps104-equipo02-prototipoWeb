"use client";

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
import { fechaEnZona, formatearDia, formatearDuracion } from "@/lib/fecha";
import { formatearTasa } from "@/lib/reportes";

// Las fuentes estandar de jsPDF no traen la raya larga: se usa un guion.
const limpio = (texto: string) => texto.replaceAll("—", "-");

interface Cabecera {
  titulo: string;
  subtitulo: string;
  periodo: string;
  resumen: string[];
}

/** Carga jsPDF solo en el navegador y al momento de exportar. */
async function crearDocumento() {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  return { doc: new jsPDF({ format: "letter", unit: "pt" }), autoTable };
}

type Doc = Awaited<ReturnType<typeof crearDocumento>>["doc"];

function dibujarCabecera(doc: Doc, c: Cabecera): number {
  const margen = 40;
  doc.setFont("helvetica", "bold").setFontSize(16).text(limpio(c.titulo), margen, 52);
  doc.setFont("helvetica", "normal").setFontSize(10);
  doc.text(limpio(c.subtitulo), margen, 70);
  doc.text(`Período: ${limpio(c.periodo)}`, margen, 84);
  doc.text(`Generado: ${selloGeneracion()}`, margen, 98);
  doc.setFont("helvetica", "bold").setFontSize(11).text("Resumen", margen, 124);
  doc.setFont("helvetica", "normal").setFontSize(10);
  c.resumen.forEach((linea, i) => doc.text(limpio(linea), margen, 140 + i * 14));
  return 140 + c.resumen.length * 14 + 10;
}

/** Paginacion "Pagina X de Y" y nota de horas en cada hoja. */
function dibujarPies(doc: Doc) {
  const total = doc.getNumberOfPages();
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();
  for (let pagina = 1; pagina <= total; pagina++) {
    doc.setPage(pagina);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(90);
    doc.text(doc.splitTextToSize(NOTA_HORAS, ancho - 200), 40, alto - 28);
    doc.text(`Página ${pagina} de ${total}`, ancho - 40, alto - 28, { align: "right" });
    doc.setTextColor(0);
  }
}

const ESTILO_TABLA = {
  styles: { font: "helvetica", fontSize: 9, cellPadding: 5 },
  headStyles: { fillColor: [232, 238, 247] as [number, number, number], textColor: 20, fontStyle: "bold" as const },
  footStyles: { fillColor: [244, 244, 244] as [number, number, number], textColor: 20, fontStyle: "bold" as const },
  margin: { left: 40, right: 40, bottom: 56 },
};

export async function exportarGrupoPdf(datos: ExportGrupo): Promise<void> {
  const { doc, autoTable } = await crearDocumento();
  const rango = rangoExportado(datos.filtro, datos.fechasJornadas);
  const { totales, mostrarHoras } = datos;

  const resumen = [
    `Tasa de asistencia: ${formatearTasa(totales.tasa)}`,
    `Presentes: ${totales.presentes} · Ausentes sin motivo: ${totales.ausentesSinMotivo} · Justificadas: ${totales.justificadas}`,
  ];
  if (mostrarHoras) {
    resumen.push(
      `Horas registradas: ${formatearDuracion(totales.minutosRegistrados)} · Horas reconocidas: ${formatearDuracion(totales.minutosReconocidos)}`,
    );
  }
  const inicio = dibujarCabecera(doc, {
    titulo: "Reporte de participación",
    subtitulo: `Grupo: ${datos.grupo}`,
    periodo: describirPeriodo(datos.filtro, rango),
    resumen,
  });

  const cabeza = ["Integrante", "Presentes", "Ausentes sin motivo", "Justificadas", "Tasa"];
  if (mostrarHoras) cabeza.push("Horas registradas", "Horas reconocidas");
  const horas = (registrados: number, reconocidos: number) =>
    mostrarHoras ? [formatearDuracion(registrados), formatearDuracion(reconocidos)] : [];

  autoTable(doc, {
    ...ESTILO_TABLA,
    startY: inicio,
    head: [cabeza],
    body: datos.filas.map((f) => [
      f.activo_en_grupo ? f.nombre : `${f.nombre} (anterior)`,
      f.presentes,
      f.ausentes_sin_motivo,
      f.justificadas,
      limpio(formatearTasa(f.tasa_asistencia)),
      ...horas(f.minutos_registrados, f.minutos_reconocidos),
    ]),
    foot: [[
      "Totales del grupo",
      totales.presentes,
      totales.ausentesSinMotivo,
      totales.justificadas,
      limpio(formatearTasa(totales.tasa)),
      ...horas(totales.minutosRegistrados, totales.minutosReconocidos),
    ]],
    showFoot: "lastPage",
    columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" } },
  });

  dibujarPies(doc);
  doc.save(nombreArchivo(rango, "pdf", datos.grupo));
}

export async function exportarPersonalPdf(datos: ExportPersonal): Promise<void> {
  const { doc, autoTable } = await crearDocumento();
  const { reporte } = datos;
  const rango = rangoExportado(datos.filtro, fechasPersonales(datos));

  const resumen = [
    `Tasa de asistencia: ${formatearTasa(reporte.tasa)}`,
    `Presentes: ${reporte.presentes} · Justificadas: ${reporte.justificadas} · Ausentes sin motivo: ${reporte.ausentesSinMotivo}`,
  ];
  if (reporte.mostrarHoras) {
    resumen.push(
      `Duración registrada: ${formatearDuracion(reporte.duracionRegistrada)} · Tiempo reconocido: ${formatearDuracion(reporte.tiempoReconocido)} · Pendiente: ${formatearDuracion(reporte.tiempoPendiente)}`,
    );
  }
  const inicio = dibujarCabecera(doc, {
    titulo: "Mi reporte personal",
    subtitulo: datos.alcance,
    periodo: describirPeriodo(datos.filtro, rango),
    resumen,
  });

  const cabeza = ["Fecha", "Grupo", "Jornada", "Estado"];
  if (reporte.mostrarHoras) cabeza.push("Registrado", "Reconocido");
  cabeza.push("Observaciones");

  autoTable(doc, {
    ...ESTILO_TABLA,
    startY: inicio,
    head: [cabeza],
    body: reporte.registros.map(({ asistencia, jornada, grupo }) => [
      formatearDia(fechaEnZona(jornada.inicio_en)),
      grupo.nombre,
      jornada.cancelada ? `${jornada.titulo} (cancelada, fuera de totales)` : jornada.titulo,
      ETIQUETA_ESTADO[asistencia.estado],
      ...(reporte.mostrarHoras
        ? [
            limpio(formatearDuracion(asistencia.duracion_minutos)),
            limpio(formatearDuracion(asistencia.minutos_reconocidos ?? asistencia.duracion_minutos)),
          ]
        : []),
      asistencia.motivo_ausencia ?? asistencia.motivo_ajuste ?? "-",
    ]),
  });

  dibujarPies(doc);
  doc.save(nombreArchivo(rango, "pdf"));
}
