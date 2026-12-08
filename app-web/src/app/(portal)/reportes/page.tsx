"use client";

import { DatosListos } from "@/components/layout/datos-listos";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Eye, Search } from "lucide-react";

import { rutaPortal, useContextoPortal, useDatosPortal } from "@/components/layout/contexto-portal";
import { BotonesExportar } from "@/components/reportes/botones-exportar";
import { EstadoErrorVista, EstadoVacioVista } from "@/components/reportes/estados-vista";
import { FiltroPeriodo } from "@/components/reportes/filtro-periodo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { obtenerReporteGrupoRpc } from "@/lib/consultas";
import { mensajeDeError } from "@/lib/errores";
import type { ExportGrupo } from "@/lib/export/comun";
import { fechaEnZona, formatearDia, formatearDuracion } from "@/lib/fecha";
import {
  type FilaReporteRpc,
  type FiltroPeriodoValor,
  calcularTasaAsistencia,
  construirReporteGrupo,
  crearFiltroInicial,
  formatearTasa,
} from "@/lib/reportes";
import type { FilaReporteGrupo } from "@/types/dominio";

type ColumnaOrden =
  | "nombre"
  | "presentes"
  | "ausencias"
  | "tasa"
  | "minutos_reconocidos";

function ReportesContenido() {
  const { contextoActivo } = useContextoPortal();
  const datos = useDatosPortal();
  const [filtro, setFiltro] = useState<FiltroPeriodoValor>(() =>
    crearFiltroInicial("mes"),
  );
  const [busqueda, setBusqueda] = useState("");
  const [columnaOrden, setColumnaOrden] = useState<ColumnaOrden>("nombre");
  const [direccionOrden, setDireccionOrden] = useState<"asc" | "desc">("asc");
  const [consulta, setConsulta] = useState<{
    clave: string;
    filas: FilaReporteRpc[] | null;
    error: string | null;
  } | null>(null);
  const [intento, setIntento] = useState(0);
  const botonDetalle = useRef<HTMLButtonElement | null>(null);
  const [integranteDetalle, setIntegranteDetalle] =
    useState<FilaReporteGrupo | null>(null);

  const esResponsable =
    contextoActivo?.tipo === "grupo" && contextoActivo.rol === "responsable";
  const grupoId = esResponsable ? contextoActivo.id : null;
  const clave = `${grupoId}|${filtro.tipo}|${filtro.desdeDia}|${filtro.hastaDia}|${intento}`;

  useEffect(() => {
    if (!grupoId) return;
    let vigente = true;
    obtenerReporteGrupoRpc(grupoId, filtro)
      .then((filas) => vigente && setConsulta({ clave, filas, error: null }))
      .catch((err) => vigente && setConsulta({
        clave,
        filas: null,
        error: mensajeDeError(err, "No se pudo obtener el reporte de participación del grupo. Inténtalo nuevamente."),
      }));
    return () => {
      vigente = false;
    };
  }, [grupoId, filtro, clave]);

  // Una respuesta de otro filtro no se muestra: mientras llega la nueva, se ve la carga.
  const vigente = consulta?.clave === clave ? consulta : null;
  const cargando = vigente === null;

  const { filas, mostrarHoras } = useMemo(() => {
    if (!grupoId || !vigente?.filas) return { filas: [], mostrarHoras: false };
    return construirReporteGrupo(datos, grupoId, filtro, vigente.filas);
  }, [datos, grupoId, filtro, vigente]);

  const filasFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    const base = termino
      ? filas.filter((f) => f.nombre.toLowerCase().includes(termino))
      : filas;

    return [...base].sort((a, b) => {
      let comparacion = 0;
      if (columnaOrden === "nombre") {
        comparacion = a.nombre.localeCompare(b.nombre, "es");
      } else if (columnaOrden === "presentes") {
        comparacion = a.presentes - b.presentes;
      } else if (columnaOrden === "ausencias") {
        comparacion = a.ausencias_total - b.ausencias_total;
      } else if (columnaOrden === "tasa") {
        comparacion = (a.tasa_asistencia ?? -1) - (b.tasa_asistencia ?? -1);
      } else {
        comparacion = a.minutos_reconocidos - b.minutos_reconocidos;
      }
      return direccionOrden === "asc" ? comparacion : -comparacion;
    });
  }, [filas, busqueda, columnaOrden, direccionOrden]);

  const totales = useMemo(() => {
    const presentes = filasFiltradas.reduce((acc, f) => acc + f.presentes, 0);
    const ausentesSinMotivo = filasFiltradas.reduce(
      (acc, f) => acc + f.ausentes_sin_motivo,
      0,
    );
    const justificadas = filasFiltradas.reduce(
      (acc, f) => acc + f.justificadas,
      0,
    );
    const minutosRegistrados = filasFiltradas.reduce(
      (acc, f) => acc + f.minutos_registrados,
      0,
    );
    const minutosReconocidos = filasFiltradas.reduce(
      (acc, f) => acc + f.minutos_reconocidos,
      0,
    );
    return {
      presentes,
      ausentesSinMotivo,
      justificadas,
      tasa: calcularTasaAsistencia(presentes, ausentesSinMotivo, justificadas),
      minutosRegistrados,
      minutosReconocidos,
    };
  }, [filasFiltradas]);

  function estadoOrden(columna: ColumnaOrden) {
    if (columna !== columnaOrden) return undefined;
    return direccionOrden === "asc" ? "ascending" : "descending";
  }

  function alternarOrden(columna: ColumnaOrden) {
    if (columnaOrden === columna) {
      setDireccionOrden((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setColumnaOrden(columna);
    setDireccionOrden(columna === "nombre" ? "asc" : "desc");
  }

  function datosExportacion(): ExportGrupo {
    return {
      grupo: contextoActivo?.nombre ?? "Grupo",
      filtro,
      filas: filasFiltradas,
      totales,
      mostrarHoras,
      fechasJornadas: datos.jornadas
        .filter((j) => j.grupo_id === grupoId && !j.cancelada)
        .map((j) => fechaEnZona(j.inicio_en)),
    };
  }

  if (!esResponsable) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-[32px] leading-9 font-semibold tracking-[-1.6px] text-forma-ink">
            Reporte de participación
          </h1>
          <p className="text-sm text-muted-foreground">
            Esta vista está disponible para los responsables del grupo.
          </p>
        </div>
        <EstadoVacioVista
          titulo="Selecciona un grupo donde seas responsable"
          descripcion="Cambia de grupo para ver el reporte completo o consulta tu historial personal en Mi reporte."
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

  const sinDatosPeriodo = filas.length === 0;
  const sinCoincidencias =
    !sinDatosPeriodo && filasFiltradas.length === 0 && busqueda.trim() !== "";
  const botonesExportarDeshabilitados =
    cargando || Boolean(vigente?.error) || filasFiltradas.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-balance text-[32px] leading-9 font-semibold tracking-[-1.6px] text-forma-ink">
            Reporte de participación
          </h1>
          <p className="text-sm text-muted-foreground">
            Desglose por integrante de {contextoActivo?.nombre}. Abre Motivos para consultar las observaciones de cada integrante.
          </p>
        </div>

      </div>

      {/* Barra superior de herramientas */}
      <div className="flex flex-col gap-3 rounded-2xl bg-forma-paper p-4 sm:p-5">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <FiltroPeriodo valor={filtro} alCambiar={setFiltro} />

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="search"
                placeholder="Buscar integrante..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="pl-10"
                aria-label="Buscar integrante"
              />
            </div>

          </div>
        </div>
        <BotonesExportar
          etiquetaPdf="Exportar PDF"
          etiquetaExcel="Exportar Excel (.xlsx)"
          deshabilitado={botonesExportarDeshabilitados}
          alExportarPdf={async () => {
            const { exportarGrupoPdf } = await import("@/lib/export/pdf");
            await exportarGrupoPdf(datosExportacion());
          }}
          alExportarExcel={async () => {
            const { exportarGrupoExcel } = await import("@/lib/export/excel");
            await exportarGrupoExcel(datosExportacion());
          }}
        />
      </div>

      {vigente?.error ? (
        <EstadoErrorVista
          mensaje={vigente.error}
          alReintentar={() => setIntento((n) => n + 1)}
        />
      ) : cargando ? (
        <Card>
          <CardContent className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : sinDatosPeriodo ? (
        <EstadoVacioVista
          titulo="Sin registros en este período"
          descripcion="No hay asistencias contabilizadas en las fechas seleccionadas. Prueba ampliando el rango de consulta."
        />
      ) : sinCoincidencias ? (
        <EstadoVacioVista
          titulo="Sin coincidencias para la búsqueda"
          descripcion={`No encontramos integrantes que coincidan con "${busqueda.trim()}".`}
          accion={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setBusqueda("")}
            >
              Limpiar búsqueda
            </Button>
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table aria-label="Participación por integrante">
              <TableHeader>
                <TableRow>
                  <TableHead aria-sort={estadoOrden("nombre")}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => alternarOrden("nombre")}
                      className="gap-1 -ml-2 font-medium"
                    >
                      <span>Integrante</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-right" aria-sort={estadoOrden("presentes")}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => alternarOrden("presentes")}
                      className="gap-1 font-medium"
                    >
                      <span>Presentes</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-right" aria-sort={estadoOrden("ausencias")}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => alternarOrden("ausencias")}
                      className="gap-1 font-medium"
                    >
                      <span>Ausentes sin motivo</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-right">Justificadas</TableHead>
                  <TableHead className="text-right" aria-sort={estadoOrden("tasa")}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => alternarOrden("tasa")}
                      className="gap-1 font-medium"
                    >
                      <span>Tasa de asistencia</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </Button>
                  </TableHead>
                  {mostrarHoras && (
                    <>
                      <TableHead className="text-right">
                        Horas registradas
                      </TableHead>
                      <TableHead className="text-right" aria-sort={estadoOrden("minutos_reconocidos")}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => alternarOrden("minutos_reconocidos")}
                          className="gap-1 font-medium"
                        >
                          <span>Horas reconocidas</span>
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        </Button>
                      </TableHead>
                    </>
                  )}
                  <TableHead className="text-right">Detalle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filasFiltradas.map((fila) => (
                  <TableRow
                    key={fila.usuario_id}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <span>{fila.nombre}</span>
                        {!fila.activo_en_grupo && (
                          <Badge variant="neutral">
                            Anterior
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fila.presentes}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fila.ausentes_sin_motivo}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fila.justificadas}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-medium">
                      {formatearTasa(fila.tasa_asistencia)}
                    </TableCell>
                    {mostrarHoras && (
                      <>
                        <TableCell className="text-right tabular-nums">
                          {formatearDuracion(fila.minutos_registrados)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums font-medium">
                          {formatearDuracion(fila.minutos_reconocidos)}
                        </TableCell>
                      </>
                    )}
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={(event) => {
                          botonDetalle.current = event.currentTarget;
                          setIntegranteDetalle(fila);
                        }}
                        aria-label={`Ver motivos de ${fila.nombre}`}
                        className="gap-1"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Motivos</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="font-semibold">
                    Totales del grupo
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">
                    {totales.presentes}
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">
                    {totales.ausentesSinMotivo}
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">
                    {totales.justificadas}
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">
                    {formatearTasa(totales.tasa)}
                  </TableCell>
                  {mostrarHoras && (
                    <>
                      <TableCell className="text-right tabular-nums font-semibold">
                        {formatearDuracion(totales.minutosRegistrados)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-semibold">
                        {formatearDuracion(totales.minutosReconocidos)}
                      </TableCell>
                    </>
                  )}
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        Las horas reconocidas son internas del grupo y no sustituyen la
        acreditación oficial de servicio social.
      </p>

      {/* Drawer lateral de motivos y ajustes */}
      <Sheet
        open={integranteDetalle !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setIntegranteDetalle(null);
        }}
      >
        <SheetContent side="right" finalFocus={botonDetalle} className="w-full rounded-l-3xl sm:max-w-md">
          {integranteDetalle && (
            <>
              <SheetHeader>
                <SheetTitle>{integranteDetalle.nombre}</SheetTitle>
                <SheetDescription>
                  Detalle de ausencias justificadas y ajustes de horas en el
                  período seleccionado.
                </SheetDescription>
              </SheetHeader>

              <div className="px-4 pb-6 space-y-6">
                <section className="space-y-2.5">
                  <h3 className="text-sm font-semibold">
                    Ausencias justificadas (
                    {integranteDetalle.motivos_justificadas.length})
                  </h3>
                  {integranteDetalle.motivos_justificadas.length === 0 ? (
                    <p className="text-xs text-forma-muted rounded-2xl bg-forma-canvas p-3">
                      Sin ausencias justificadas registradas en este período.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {integranteDetalle.motivos_justificadas.map(
                        (item, idx) => (
                          <div
                            key={`${item.fecha}-${idx}`}
                            className="rounded-2xl bg-forma-canvas p-3 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">
                                {item.jornada_titulo}
                              </span>
                              <span>{formatearDia(item.fecha)}</span>
                            </div>
                            <p className="text-sm">{item.motivo}</p>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </section>

                {mostrarHoras && (
                  <section className="space-y-2.5">
                    <h3 className="text-sm font-semibold">
                      Ajustes de horas ({integranteDetalle.ajustes_horas.length})
                    </h3>
                    {integranteDetalle.ajustes_horas.length === 0 ? (
                      <p className="text-xs text-forma-muted rounded-2xl bg-forma-canvas p-3">
                        No hubo recortes ni ajustes sobre las horas registradas.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {integranteDetalle.ajustes_horas.map((ajuste, idx) => (
                          <div
                            key={`${ajuste.fecha}-${idx}`}
                            className="rounded-2xl bg-forma-canvas p-3 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">
                                {ajuste.jornada_titulo}
                              </span>
                              <span>{formatearDia(ajuste.fecha)}</span>
                            </div>
                            <div className="flex flex-wrap gap-3 text-xs">
                              <span>
                                Registrado:{" "}
                                <strong>
                                  {formatearDuracion(ajuste.duracion_minutos)}
                                </strong>
                              </span>
                              <span>
                                Reconocido:{" "}
                                <strong>
                                  {formatearDuracion(
                                    ajuste.minutos_reconocidos,
                                  )}
                                </strong>
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {ajuste.motivo_ajuste}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default function ReportesPage() {
  return (
    <DatosListos>
      <ReportesContenido />
    </DatosListos>
  );
}
