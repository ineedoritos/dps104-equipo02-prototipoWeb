"use client";

import { usePortal } from "@/components/layout/contexto-portal";
import { EstadoErrorVista } from "@/components/reportes/estados-vista";
import { Skeleton } from "@/components/ui/skeleton";

export function DatosListos({ children }: { children: React.ReactNode }) {
  const { estado, error, recargar } = usePortal();

  if (estado === "cargando") {
    return (
      <div aria-busy="true" aria-label="Cargando tu información" className="space-y-4">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (estado === "error") {
    return (
      <EstadoErrorVista
        mensaje={error ?? "No pudimos cargar tu información. Inténtalo de nuevo."}
        alReintentar={recargar}
      />
    );
  }

  return children;
}
