import { obtenerSupabase } from "@/lib/supabase/client";
import type { FilaReporteRpc, FiltroPeriodoValor } from "@/lib/reportes";
import type { FotoJornada, SolicitudRevision } from "@/types/dominio";

/** Reporte por integrante. El RPC rechaza a quien no es responsable del grupo. */
export async function obtenerReporteGrupoRpc(
  grupoId: string,
  filtro: FiltroPeriodoValor,
): Promise<FilaReporteRpc[]> {
  const todo = filtro.tipo === "todo";
  const { data, error } = await obtenerSupabase().rpc("obtener_reporte_grupo", {
    p_grupo_id: grupoId,
    p_desde: todo || !filtro.desdeDia ? null : filtro.desdeDia,
    p_hasta: todo || !filtro.hastaDia ? null : filtro.hastaDia,
  });
  if (error) throw error;
  return ((data ?? []) as FilaReporteRpc[]).map((f) => ({
    ...f,
    tasa_asistencia: f.tasa_asistencia === null ? null : Number(f.tasa_asistencia),
  }));
}

/** Foto activa con un enlace firmado de corta duracion (el bucket es privado). */
export interface FotoConEnlace extends FotoJornada {
  url: string | null;
}

export interface DatosAuditoria {
  solicitudes: SolicitudRevision[];
  fotos: FotoConEnlace[];
}

const SEGUNDOS_ENLACE = 60 * 60;

/** Solicitudes y evidencias de las jornadas dadas. RLS y Storage deciden que se ve. */
export async function cargarAuditoria(jornadaIds: string[]): Promise<DatosAuditoria> {
  if (jornadaIds.length === 0) return { solicitudes: [], fotos: [] };
  const supabase = obtenerSupabase();
  const [solicitudes, fotos] = await Promise.all([
    supabase
      .from("solicitudes_revision")
      .select("id, jornada_id, participante_id, motivo_solicitud, estado, motivo_resolucion, resuelta_por, creado_en, resuelta_en")
      .in("jornada_id", jornadaIds)
      .order("creado_en", { ascending: false }),
    supabase
      .from("fotos_jornada")
      .select("id, jornada_id, autor_id, ruta_storage, origen, retirada_en, creado_en")
      .in("jornada_id", jornadaIds)
      // Un responsable tambien puede leer las retiradas: aqui solo van las activas.
      .is("retirada_en", null)
      .order("creado_en", { ascending: false }),
  ]);
  if (solicitudes.error) throw solicitudes.error;
  if (fotos.error) throw fotos.error;

  const filas = (fotos.data ?? []) as FotoJornada[];
  let enlaces = new Map<string, string>();
  if (filas.length > 0) {
    const { data, error } = await supabase.storage
      .from("evidencias")
      .createSignedUrls(filas.map((f) => f.ruta_storage), SEGUNDOS_ENLACE);
    if (error) throw error;
    enlaces = new Map(
      (data ?? []).flatMap((e) => (e.path && e.signedUrl ? [[e.path, e.signedUrl] as const] : [])),
    );
  }

  return {
    solicitudes: (solicitudes.data ?? []) as SolicitudRevision[],
    fotos: filas.map((f) => ({ ...f, url: enlaces.get(f.ruta_storage) ?? null })),
  };
}
