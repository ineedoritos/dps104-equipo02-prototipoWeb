"use client";

import { DatosListos } from "@/components/layout/datos-listos";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { rutaPortal, useContextoPortal, useDatosPortal } from "@/components/layout/contexto-portal";
import { BotonesExportar } from "@/components/reportes/botones-exportar";
import { Clock3, HeartPulse, ListChecks, Timer } from "lucide-react";

import { EstadoVacioVista } from "@/components/reportes/estados-vista";
import { Metrica } from "@/components/reportes/metrica";
import { FiltroPeriodo } from "@/components/reportes/filtro-periodo";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ExportPersonal } from "@/lib/export/comun";
import { fechaEnZona, formatearDia, formatearDuracion } from "@/lib/fecha";
import {
  type FiltroPeriodoValor,
  crearFiltroInicial,
  formatearTasa,
  obtenerGruposPersonales,
  obtenerMiReportePersonal,
} from "@/lib/reportes";
import type { EstadoAsistencia } from "@/types/dominio";

const BADGE_ESTADO: Record<
  EstadoAsistencia,
  { texto: string; variante: "mint" | "peach" | "rose" }
> = {
  presente: { texto: "Presente", variante: "mint" },
  justificada: { texto: "Justificada", variante: "peach" },
  ausente: { texto: "Ausente sin motivo", variante: "rose" },
};

function MiReporteContenido() {
  const router = useRouter();
  const parametros = useSearchParams();
  const { contextoActivo } = useContextoPortal();
  const datos = useDatosPortal();
  const [filtro, setFiltro] = useState<FiltroPeriodoValor>(() =>
    crearFiltroInicial("todo"),
  );

  const gruposPersonales = useMemo(() => obtenerGruposPersonales(datos), [datos]);

  const alcance = parametros.get("alcance");
  const grupoPersonal = gruposPersonales.find(({ grupo }) => grupo.id === alcance)?.grupo;
  const grupoFiltro = grupoPersonal?.id ?? "todos";

  const reporte = useMemo(
    () => obtenerMiReportePersonal(datos, grupoFiltro, filtro),
    [datos, grupoFiltro, filtro],
  );

  const datosExportacion = (): ExportPersonal => ({
    alcance: grupoPersonal ? `Grupo: ${grupoPersonal.nombre}` : "Todos mis grupos",
    filtro,
    reporte,
  });

  const sinGrupos = gruposPersonales.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-balance text-[32px] leading-9 font-semibold tracking-[-1.6px] text-forma-ink">
            Mi reporte personal
          </h1>
          <p className="text-sm text-muted-foreground">
            Consulta tus asistencias, horas registradas y motivos de ajuste en
            todos tus grupos.
          </p>
        </div>

      </div>

      {/* Filtros y exportacion */}
      <div className="flex flex-col gap-3 rounded-2xl bg-forma-paper p-4 sm:p-5">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={grupoFiltro}
              onValueChange={(val) => router.replace(rutaPortal("/mi-reporte", contextoActivo?.id, { alcance: val ?? "todos" }), { scroll: false })}
            >
              <SelectTrigger aria-label="Filtrar por grupo" className="w-full sm:w-auto">
                <SelectValue>{grupoPersonal?.nombre ?? "Todos mis grupos"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos mis grupos</SelectItem>
                {gruposPersonales.map(({ grupo, esAnterior }) => (
                  <SelectItem key={grupo.id} value={grupo.id}>
                    {grupo.nombre}
                    {esAnterior ? " (Anterior)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <FiltroPeriodo valor={filtro} alCambiar={setFiltro} />
          </div>

        </div>
        <BotonesExportar
          etiquetaPdf="Exportar mi PDF"
          etiquetaExcel="Exportar mi Excel (.xlsx)"
          deshabilitado={reporte.registros.length === 0}
          alExportarPdf={async () => {
            const { exportarPersonalPdf } = await import("@/lib/export/pdf");
            await exportarPersonalPdf(datosExportacion());
          }}
          alExportarExcel={async () => {
            const { exportarPersonalExcel } = await import("@/lib/export/excel");
            await exportarPersonalExcel(datosExportacion());
          }}
        />
      </div>

      {sinGrupos ? (
        <EstadoVacioVista
          titulo="Todavía no perteneces a ningún grupo"
          descripcion="Únete a un grupo o crea uno desde la aplicación móvil. Cuando tengas asistencias, aparecerán aquí."
        />
      ) : reporte.registros.length === 0 ? (
        <EstadoVacioVista
          titulo="Sin asistencias en este período"
          descripcion="Aún no tienes registros personales en el grupo y rango seleccionados."
        />
      ) : (
        <>
          <dl aria-label="Indicadores personales" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metrica icono={HeartPulse} tono="blue" etiqueta="Tasa de asistencia"
              valor={formatearTasa(reporte.tasa)} detalle="Sobre jornadas activas" />
            <Metrica icono={ListChecks} tono="mint" etiqueta="Registros de asistencia"
              valor={`${reporte.presentes} presentes`}
              detalle={`${reporte.justificadas} justificadas · ${reporte.ausentesSinMotivo} sin motivo`} />
            {reporte.mostrarHoras && (
              <>
                <Metrica icono={Timer} tono="lilac" etiqueta="Duración registrada"
                  valor={formatearDuracion(reporte.duracionRegistrada)} detalle="Tiempo marcado en jornadas" />
                <Metrica icono={Clock3} tono="blue" etiqueta="Tiempo reconocido"
                  valor={formatearDuracion(reporte.tiempoReconocido)}
                  detalle={`Pendiente: ${formatearDuracion(reporte.tiempoPendiente)}`} />
              </>
            )}
          </dl>

          <Card>
            <CardContent className="p-0">
              <Table aria-label="Mis registros de asistencia">
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Grupo</TableHead>
                    <TableHead>Jornada</TableHead>
                    <TableHead>Estado</TableHead>
                    {reporte.mostrarHoras && <TableHead>Horas</TableHead>}
                    <TableHead>Observaciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reporte.registros.map(
                    ({ asistencia, jornada, grupo, esGrupoAnterior }) => {
                      const badge = BADGE_ESTADO[asistencia.estado];
                      const huboRecorte =
                        asistencia.duracion_minutos !== null &&
                        asistencia.minutos_reconocidos !== null &&
                        asistencia.minutos_reconocidos <
                          asistencia.duracion_minutos;

                      return (
                        <TableRow
                          key={asistencia.id}
                          className={
                            jornada.cancelada ? "opacity-70 bg-muted/20" : undefined
                          }
                        >
                          <TableCell className="whitespace-nowrap text-xs">
                            {formatearDia(fechaEnZona(jornada.inicio_en))}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-sm">
                                {grupo.nombre}
                              </span>
                              {esGrupoAnterior && (
                                <Badge
                                  variant="neutral"
                                >
                                  Anterior
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{jornada.titulo}</span>
                              {jornada.cancelada && (
                                <Badge
                                  variant="rose"
                                >
                                  Cancelada · excluida de totales
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={badge.variante}>
                              {badge.texto}
                            </Badge>
                          </TableCell>
                          {reporte.mostrarHoras && (
                            <TableCell className="text-xs whitespace-nowrap">
                              {asistencia.duracion_minutos !== null ? (
                                <div className="space-y-0.5">
                                  <div>
                                    Reconocido:{" "}
                                    <strong>
                                      {formatearDuracion(
                                        asistencia.minutos_reconocidos,
                                      )}
                                    </strong>
                                  </div>
                                  <div className="text-muted-foreground">
                                    Registrado:{" "}
                                    {formatearDuracion(
                                      asistencia.duracion_minutos,
                                    )}
                                  </div>
                                </div>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                          )}
                          <TableCell className="text-xs max-w-xs">
                            {asistencia.motivo_ausencia ? (
                              <span>{asistencia.motivo_ausencia}</span>
                            ) : asistencia.motivo_ajuste ? (
                              <span
                                className={
                                  huboRecorte
                                    ? "inline-block rounded-full bg-forma-peach px-2 py-1 text-forma-peach-ink font-medium"
                                    : undefined
                                }
                              >
                                {asistencia.motivo_ajuste}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    },
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function MiReportePage() {
  return (
    <DatosListos>
      <MiReporteContenido />
    </DatosListos>
  );
}
