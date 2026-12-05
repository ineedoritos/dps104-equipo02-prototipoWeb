"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import { cargarDatosPortal, type DatosPortal } from "@/lib/datos";
import { mensajeDeError } from "@/lib/errores";
import { obtenerSupabase } from "@/lib/supabase/client";
import type { RolGrupo } from "@/types/dominio";

export type { RolGrupo };

export interface ContextoPortal {
  id: string;
  nombre: string;
  descripcion: string;
  tipo: "grupo" | "personal";
  rol?: RolGrupo;
}

export function rutaPortal(
  ruta: string,
  grupoId?: string,
  filtros?: Record<string, string>,
): string {
  const parametros = new URLSearchParams(filtros);
  if (grupoId) parametros.set("grupo", grupoId);
  const consulta = parametros.toString();
  return consulta ? `${ruta}?${consulta}` : ruta;
}

type EstadoCarga = "cargando" | "listo" | "error";

interface ValorPortal {
  estado: EstadoCarga;
  error: string | null;
  datos: DatosPortal | null;
  /** Grupos activos de la cuenta con su rol en cada uno. */
  contextos: ContextoPortal[];
  contextoActivo: ContextoPortal | null;
  recargar: () => void;
  cerrarSesion: () => Promise<void>;
}

const PortalContext = createContext<ValorPortal | null>(null);

/** Grupos donde la cuenta sigue activa (sin `retirado_en`). */
function contextosDe(datos: DatosPortal): ContextoPortal[] {
  return datos.integrantes
    .filter((i) => i.usuario_id === datos.usuarioId && i.retirado_en === null)
    .flatMap((i) => {
      const grupo = datos.grupos.find((g) => g.id === i.grupo_id);
      if (!grupo) return [];
      return [{
        id: grupo.id,
        nombre: grupo.nombre,
        descripcion: grupo.descripcion ?? "",
        tipo: "grupo" as const,
        rol: i.rol,
      }];
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/**
 * Sesion y datos del portal. Sin sesion se vuelve a /login. Los datos se
 * leen una vez por sesion; cada vista puede pedir `recargar`.
 */
export function ContextoPortalProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const grupoId = useSearchParams().get("grupo");
  const [estado, setEstado] = useState<EstadoCarga>("cargando");
  const [error, setError] = useState<string | null>(null);
  const [datos, setDatos] = useState<DatosPortal | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    let supabase: ReturnType<typeof obtenerSupabase>;
    try {
      supabase = obtenerSupabase();
    } catch {
      // Sin configuracion no hay a que conectarse: se muestra el error con reintento.
      queueMicrotask(() => {
        if (!vigente) return;
        setError("El portal no está configurado para conectarse. Revisa el archivo .env.local.");
        setEstado("error");
      });
      return () => {
        vigente = false;
      };
    }

    (async () => {
      try {
        const { data, error: errorSesion } = await supabase.auth.getUser();
        if (!vigente) return;
        if (errorSesion || !data.user) {
          router.replace("/login");
          return;
        }
        const leidos = await cargarDatosPortal(data.user.id);
        if (!vigente) return;
        setDatos(leidos);
        setEstado("listo");
      } catch (err) {
        if (!vigente) return;
        setError(mensajeDeError(err, "No pudimos cargar tu información. Inténtalo de nuevo."));
        setEstado("error");
      }
    })();

    // Si la sesion expira o se cierra en otra pestana, no se quedan datos a la vista.
    const { data: suscripcion } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_OUT") {
        setDatos(null);
        router.replace("/login");
      }
    });

    return () => {
      vigente = false;
      suscripcion.subscription.unsubscribe();
    };
  }, [router, intento]);

  const recargar = useCallback(() => {
    setEstado("cargando");
    setError(null);
    setIntento((n) => n + 1);
  }, []);

  const cerrarSesion = useCallback(async () => {
    await obtenerSupabase().auth.signOut({ scope: "local" });
    setDatos(null);
    router.replace("/login");
  }, [router]);

  const valor = useMemo<ValorPortal>(() => {
    const contextos = datos ? contextosDe(datos) : [];
    return {
      estado,
      error,
      datos,
      contextos,
      contextoActivo: contextos.find((c) => c.id === grupoId) ?? null,
      recargar,
      cerrarSesion,
    };
  }, [estado, error, datos, grupoId, recargar, cerrarSesion]);

  return <PortalContext.Provider value={valor}>{children}</PortalContext.Provider>;
}

export function usePortal(): ValorPortal {
  const valor = useContext(PortalContext);
  if (!valor) throw new Error("usePortal debe usarse dentro de ContextoPortalProvider.");
  return valor;
}

export function useContextoPortal() {
  return { contextoActivo: usePortal().contextoActivo };
}

/** Datos ya cargados. El shell solo dibuja las vistas cuando estan listos. */
export function useDatosPortal(): DatosPortal {
  const { datos } = usePortal();
  if (!datos) throw new Error("Los datos del portal aun no estan cargados.");
  return datos;
}
