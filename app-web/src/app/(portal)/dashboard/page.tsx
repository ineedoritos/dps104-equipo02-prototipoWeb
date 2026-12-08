"use client";

import { DatosListos } from "@/components/layout/datos-listos";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ClipboardList, Clock3, HeartPulse, Users } from "lucide-react";

import { GraficosDashboard } from "@/components/charts/graficos-dashboard";
import { rutaPortal, useContextoPortal, useDatosPortal } from "@/components/layout/contexto-portal";
import { EstadoVacioVista } from "@/components/reportes/estados-vista";
import { Metrica } from "@/components/reportes/metrica";
import { FiltroPeriodo } from "@/components/reportes/filtro-periodo";
import { Button } from "@/components/ui/button";
import { formatearDuracion } from "@/lib/fecha";
import {
  type FiltroPeriodoValor,
  crearFiltroInicial,
  formatearTasa,
  obtenerResumenDashboard,
} from "@/lib/reportes";

function DashboardContenido() {
  const { contextoActivo } = useContextoPortal();
  const datos = useDatosPortal();
  const [filtro, setFiltro] = useState<FiltroPeriodoValor>(() =>
    crearFiltroInicial("mes"),
  );

  const esResponsable =
    contextoActivo?.tipo === "grupo" && contextoActivo.rol === "responsable";

  const resumen = useMemo(() => {
    if (!contextoActivo || contextoActivo.tipo !== "grupo") return null;
    return obtenerResumenDashboard(datos, contextoActivo.id, filtro);
  }, [datos, contextoActivo, filtro]);

  if (!esResponsable) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-[32px] leading-9 font-semibold tracking-[-1.6px] text-forma-ink">
            Resumen del grupo
          </h1>
          <p className="text-sm text-muted-foreground">
            El panel de estadísticas está disponible para los responsables del
            grupo.
          </p>
        </div>
        <EstadoVacioVista
          titulo="Selecciona un grupo donde seas responsable"
          descripcion="Puedes elegir otro grupo desde el selector o consultar tu historial personal en Mi reporte."
          accion={
            <div className="flex flex-wrap justify-center gap-2">
              <Button nativeButton={false} render={<Link href={rutaPortal("/grupos", contextoActivo?.id)} />} size="sm">
                Ir a Grupos
              </Button>
              <Button
                nativeButton={false}
                render={<Link href={rutaPortal("/mi-reporte", contextoActivo?.id)} />}
                variant="outline"
                size="sm"
              >
                Ver mi reporte
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const sinRegistros =
    !resumen ||
    resumen.totalPresentes + resumen.totalAusencias === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-balance text-[32px] leading-9 font-semibold tracking-[-1.6px] text-forma-ink">
            Resumen
          </h1>
          <p className="text-sm text-muted-foreground">
            Asistencia, jornadas y horas del período seleccionado.
          </p>
        </div>

      </div>

      {/* Barra de filtros de periodo */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl bg-forma-paper p-4 sm:p-5">
        <FiltroPeriodo valor={filtro} alCambiar={setFiltro} />


      </div>

      {sinRegistros ? (
        <EstadoVacioVista
          titulo="Sin registros en este período"
          descripcion="No hay asistencias contabilizadas en las fechas seleccionadas. Cambia el rango o selecciona Todo para ver el histórico."
        />
      ) : (
        <>
          {/* Grid de tarjetas KPI */}
          <dl aria-label="Indicadores del período" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metrica icono={HeartPulse} tono="blue" etiqueta="Tasa de asistencia"
              valor={formatearTasa(resumen.tasaAsistencia)}
              detalle={`${resumen.totalPresentes + resumen.totalAusencias} registros válidos`} />
            <Metrica icono={Users} tono="mint" etiqueta="Presentes / ausencias"
              valor={`${resumen.totalPresentes} / ${resumen.totalAusencias}`}
              detalle={`${resumen.totalAusentesSinMotivo} sin motivo · ${resumen.totalJustificadas} justificadas`} />
            <Metrica icono={CalendarDays} tono="peach" etiqueta="Jornadas contabilizadas"
              valor={resumen.jornadasContabilizadas}
              detalle={resumen.jornadasCanceladas ? `${resumen.jornadasCanceladas} canceladas excluidas` : "Sin jornadas canceladas"} />
            {resumen.mostrarHoras && (
              <Metrica icono={Clock3} tono="lilac" etiqueta="Horas reconocidas"
                valor={formatearDuracion(resumen.minutosReconocidos)}
                detalle={`De ${formatearDuracion(resumen.minutosRegistrados)} registradas`} />
            )}
          </dl>

          <GraficosDashboard
            presentes={resumen.totalPresentes}
            justificadas={resumen.totalJustificadas}
            ausentesSinMotivo={resumen.totalAusentesSinMotivo}
            tendencia={resumen.tendenciaPorJornada}
          />
        </>
      )}
      <div className="flex flex-wrap items-center gap-2">
          <Button
            nativeButton={false}
            render={<Link href={rutaPortal("/reportes", contextoActivo?.id)} />}
            variant="outline"
            size="sm"
            className="gap-1.5"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Ver reporte detallado</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            nativeButton={false}
            render={<Link href={rutaPortal("/jornadas", contextoActivo?.id)} />}
            variant="outline"
            size="sm"
            className="gap-1.5"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Explorar jornadas</span>
          </Button>
        </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <DatosListos>
      <DashboardContenido />
    </DatosListos>
  );
}
