"use client";

import { DatosListos } from "@/components/layout/datos-listos";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Camera, ClipboardCheck, MessageSquareWarning } from "lucide-react";

import { rutaPortal, useContextoPortal, useDatosPortal } from "@/components/layout/contexto-portal";
import { EstadoErrorVista, EstadoVacioVista } from "@/components/reportes/estados-vista";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cargarAuditoria, type DatosAuditoria, type FotoConEnlace } from "@/lib/consultas";
import { mensajeDeError } from "@/lib/errores";
import { ETIQUETA_ESTADO } from "@/lib/export/comun";
import { fechaEnZona, formatearDia, formatearDuracion, formatearFecha } from "@/lib/fecha";
import { obtenerNombreUsuario } from "@/lib/reportes";
import type { EstadoSolicitud, Jornada } from "@/types/dominio";

const ETIQUETA_SOLICITUD: Record<EstadoSolicitud, string> = {
  pendiente: "Pendiente",
  resuelta: "Resuelta",
  rechazada: "Rechazada",
};

const TONO_SOLICITUD: Record<EstadoSolicitud, "peach" | "mint" | "rose"> = {
  pendiente: "peach",
  resuelta: "mint",
  rechazada: "rose",
};

/** Validaciones, solicitudes y evidencias del grupo. Solo consulta: se resuelven en la app movil. */
function AuditoriaContenido() {
  const { contextoActivo } = useContextoPortal();
  const datos = useDatosPortal();
  const esResponsable = contextoActivo?.tipo === "grupo" && contextoActivo.rol === "responsable";
  const grupoId = esResponsable ? contextoActivo.id : null;

  const jornadas = useMemo(
    () =>
      datos.jornadas
        .filter((j) => j.grupo_id === grupoId)
        .sort((a, b) => b.inicio_en.localeCompare(a.inicio_en)),
    [datos, grupoId],
  );
  const porId = useMemo(() => new Map(jornadas.map((j) => [j.id, j])), [jornadas]);

  const [jornadaFiltro, setJornadaFiltro] = useState("todas");
  const [estadoSolicitud, setEstadoSolicitud] = useState<"todas" | EstadoSolicitud>("todas");
  const [intento, setIntento] = useState(0);
  const [resultado, setResultado] = useState<{
    clave: string;
    datos: DatosAuditoria | null;
    error: string | null;
  } | null>(null);
  const [fotoAmpliada, setFotoAmpliada] = useState<FotoConEnlace | null>(null);
  const botonFoto = useRef<HTMLButtonElement | null>(null);

  const idsJornadas = useMemo(() => jornadas.map((j) => j.id), [jornadas]);
  const clave = `${grupoId}|${idsJornadas.length}|${intento}`;

  useEffect(() => {
    if (!grupoId) return;
    let vigente = true;
    cargarAuditoria(idsJornadas)
      .then((leidos) => vigente && setResultado({ clave, datos: leidos, error: null }))
      .catch((err) =>
        vigente &&
        setResultado({
          clave,
          datos: null,
          error: mensajeDeError(err, "No se pudo cargar la auditoría del grupo. Inténtalo de nuevo."),
        }),
      );
    return () => {
      vigente = false;
    };
  }, [grupoId, idsJornadas, clave]);

  if (!esResponsable) {
    return (
      <div className="space-y-6">
        <h1 className="text-balance text-[32px] leading-9 font-semibold tracking-[-1.6px] text-forma-ink">Auditoría</h1>
        <EstadoVacioVista
          titulo="Selecciona un grupo donde seas responsable"
          descripcion="La auditoría de validaciones, solicitudes y evidencias está disponible para los responsables del grupo."
          accion={
            <Button nativeButton={false} render={<Link href={rutaPortal("/grupos", contextoActivo?.id)} />} size="sm">
              Ir a Grupos
            </Button>
          }
        />
      </div>
    );
  }

  const vigente = resultado?.clave === clave ? resultado : null;
  const enJornada = (jornadaId: string) => jornadaFiltro === "todas" || jornadaId === jornadaFiltro;

  const pendientes = datos.asistencias
    .filter((a) => a.estado_validacion === "pendiente" && porId.has(a.jornada_id) && enJornada(a.jornada_id))
    .map((a) => ({ asistencia: a, jornada: porId.get(a.jornada_id) as Jornada }))
    .sort((a, b) => b.jornada.inicio_en.localeCompare(a.jornada.inicio_en));
  const solicitudes = (vigente?.datos?.solicitudes ?? []).filter(
    (s) => enJornada(s.jornada_id) && (estadoSolicitud === "todas" || s.estado === estadoSolicitud),
  );
  const fotos = (vigente?.datos?.fotos ?? []).filter((f) => enJornada(f.jornada_id));
  const nombre = (id: string) => obtenerNombreUsuario(datos, id);
  const titulo = (jornadaId: string) => porId.get(jornadaId)?.titulo ?? "Jornada";
  const dia = (jornadaId: string) => {
    const j = porId.get(jornadaId);
    return j ? formatearDia(fechaEnZona(j.inicio_en)) : "";
  };

  const carga = (
    <div aria-busy="true" className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
  const error = vigente?.error ? (
    <EstadoErrorVista mensaje={vigente.error} alReintentar={() => setIntento((n) => n + 1)} />
  ) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-balance text-[32px] leading-9 font-semibold tracking-[-1.6px] text-forma-ink">Auditoría</h1>
        <p className="text-sm text-muted-foreground">
          Consulta lo que falta validar, las solicitudes de revisión y las fotos de evidencia de {contextoActivo.nombre}.
          Las decisiones se toman desde la aplicación móvil.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-forma-paper p-4 sm:p-5">
        <Select value={jornadaFiltro} onValueChange={(v) => setJornadaFiltro(v ?? "todas")}>
          <SelectTrigger aria-label="Filtrar por jornada" className="w-full sm:w-auto">
            <SelectValue>
              {jornadaFiltro === "todas" ? "Todas las jornadas" : titulo(jornadaFiltro)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las jornadas</SelectItem>
            {jornadas.map((j) => (
              <SelectItem key={j.id} value={j.id}>
                {j.titulo} · {formatearDia(fechaEnZona(j.inicio_en))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="validaciones" className="space-y-4">
        <TabsList aria-label="Secciones de auditoría">
          <TabsTrigger value="validaciones" className="gap-1.5">
            <ClipboardCheck aria-hidden="true" className="h-4 w-4" />
            Validaciones pendientes ({pendientes.length})
          </TabsTrigger>
          <TabsTrigger value="solicitudes" className="gap-1.5">
            <MessageSquareWarning aria-hidden="true" className="h-4 w-4" />
            Solicitudes de revisión
          </TabsTrigger>
          <TabsTrigger value="evidencias" className="gap-1.5">
            <Camera aria-hidden="true" className="h-4 w-4" />
            Evidencias
          </TabsTrigger>
        </TabsList>

        <TabsContent value="validaciones">
          {pendientes.length === 0 ? (
            <EstadoVacioVista
              titulo="No hay registros por validar"
              descripcion="Cuando un grupo pida validar la participación, los registros que esperan aprobación aparecerán aquí."
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table aria-label="Registros pendientes de validación">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Jornada</TableHead>
                      <TableHead>Participante</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Origen</TableHead>
                      <TableHead className="text-right">Tiempo reconocido</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendientes.map(({ asistencia, jornada }) => (
                      <TableRow key={asistencia.id}>
                        <TableCell className="whitespace-nowrap text-xs">{formatearDia(fechaEnZona(jornada.inicio_en))}</TableCell>
                        <TableCell>{jornada.titulo}</TableCell>
                        <TableCell className="font-medium">{nombre(asistencia.participante_id)}</TableCell>
                        <TableCell>{ETIQUETA_ESTADO[asistencia.estado]}</TableCell>
                        <TableCell>{asistencia.origen === "qr" ? "Código QR" : "Manual"}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatearDuracion(asistencia.minutos_reconocidos ?? asistencia.duracion_minutos)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="solicitudes" className="space-y-3">
          <Select value={estadoSolicitud} onValueChange={(v) => setEstadoSolicitud((v ?? "todas") as typeof estadoSolicitud)}>
            <SelectTrigger aria-label="Filtrar por estado de la solicitud" className="w-full sm:w-auto">
              <SelectValue>{estadoSolicitud === "todas" ? "Todos los estados" : ETIQUETA_SOLICITUD[estadoSolicitud]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todos los estados</SelectItem>
              <SelectItem value="pendiente">Pendiente</SelectItem>
              <SelectItem value="resuelta">Resuelta</SelectItem>
              <SelectItem value="rechazada">Rechazada</SelectItem>
            </SelectContent>
          </Select>
          {error ?? (!vigente ? carga : solicitudes.length === 0 ? (
            <EstadoVacioVista
              titulo="No hay solicitudes de revisión"
              descripcion="Cuando un participante pida revisar su registro desde la aplicación móvil, la solicitud aparecerá aquí."
            />
          ) : (
            <ul className="space-y-2">
              {solicitudes.map((s) => (
                <li key={s.id}>
                  <Card>
                    <CardContent className="space-y-2 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">
                          {nombre(s.participante_id)}
                          <span className="font-normal text-muted-foreground"> · {titulo(s.jornada_id)} · {dia(s.jornada_id)}</span>
                        </p>
                        <Badge variant={TONO_SOLICITUD[s.estado]}>{ETIQUETA_SOLICITUD[s.estado]}</Badge>
                      </div>
                      <p className="text-sm"><span className="text-muted-foreground">Motivo: </span>{s.motivo_solicitud}</p>
                      {s.motivo_resolucion && (
                        <p className="text-sm"><span className="text-muted-foreground">Respuesta: </span>{s.motivo_resolucion}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Enviada el {formatearFecha(s.creado_en, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}
                      </p>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          ))}
        </TabsContent>

        <TabsContent value="evidencias">
          {error ?? (!vigente ? carga : fotos.length === 0 ? (
            <EstadoVacioVista
              titulo="No hay fotos de evidencia"
              descripcion="Las fotos que los integrantes suban en la aplicación móvil aparecerán aquí. Las fotos retiradas no se muestran."
            />
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {fotos.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={(e) => {
                      botonFoto.current = e.currentTarget;
                      setFotoAmpliada(f);
                    }}
                    className="block w-full overflow-hidden rounded-2xl bg-forma-paper text-left focus-visible:outline-2 focus-visible:outline-ring"
                    aria-label={`Ampliar foto de ${nombre(f.autor_id)} en ${titulo(f.jornada_id)}`}
                  >
                    {f.url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- enlace firmado y temporal de Storage
                      <img src={f.url} alt="" className="aspect-square w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="grid aspect-square place-items-center text-xs text-muted-foreground">Foto no disponible</div>
                    )}
                    <div className="space-y-0.5 p-2.5 text-xs">
                      <p className="font-medium text-foreground">{nombre(f.autor_id)}</p>
                      <p className="text-muted-foreground">{titulo(f.jornada_id)} · {dia(f.jornada_id)}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </TabsContent>
      </Tabs>

      <Sheet open={fotoAmpliada !== null} onOpenChange={(abierto) => !abierto && setFotoAmpliada(null)}>
        <SheetContent side="right" finalFocus={botonFoto} className="w-full rounded-l-3xl sm:max-w-xl">
          {fotoAmpliada && (
            <>
              <SheetHeader>
                <SheetTitle>{titulo(fotoAmpliada.jornada_id)}</SheetTitle>
                <SheetDescription>
                  Foto de {nombre(fotoAmpliada.autor_id)} ·{" "}
                  {formatearFecha(fotoAmpliada.creado_en, { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}
                  {" · "}
                  {fotoAmpliada.origen === "camara" ? "Tomada con la cámara" : "Elegida de la galería"}
                </SheetDescription>
              </SheetHeader>
              <div className="px-4 pb-6">
                {fotoAmpliada.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- enlace firmado y temporal de Storage
                  <img
                    src={fotoAmpliada.url}
                    alt={`Evidencia de ${nombre(fotoAmpliada.autor_id)} en ${titulo(fotoAmpliada.jornada_id)}`}
                    className="w-full rounded-2xl"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">No pudimos abrir esta foto. Recarga la página para intentarlo de nuevo.</p>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default function AuditoriaPage() {
  return (
    <DatosListos>
      <AuditoriaContenido />
    </DatosListos>
  );
}
