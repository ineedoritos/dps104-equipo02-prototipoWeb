"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface BotonesExportarProps {
  etiquetaPdf: string;
  etiquetaExcel: string;
  /** Sin registros no hay nada que exportar. */
  deshabilitado: boolean;
  alExportarPdf: () => Promise<void>;
  alExportarExcel: () => Promise<void>;
}

type Formato = "pdf" | "excel";

/** Genera el archivo en el navegador; nunca envia los datos a otro servicio. */
export function BotonesExportar(props: BotonesExportarProps) {
  const [generando, setGenerando] = useState<Formato | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function exportar(formato: Formato) {
    setGenerando(formato);
    setError(null);
    try {
      await (formato === "pdf" ? props.alExportarPdf() : props.alExportarExcel());
    } catch {
      setError(
        `No pudimos generar el archivo ${formato === "pdf" ? "PDF" : "de Excel"}. Inténtalo de nuevo.`,
      );
    } finally {
      setGenerando(null);
    }
  }

  const motivo = props.deshabilitado ? "No hay registros para exportar en este período." : undefined;

  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {(["pdf", "excel"] as const).map((formato) => (
          <Button
            key={formato}
            type="button"
            variant="outline"
            size="sm"
            disabled={props.deshabilitado || generando !== null}
            title={motivo}
            onClick={() => exportar(formato)}
            className="gap-1.5"
          >
            {generando === formato ? (
              <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span>
              {generando === formato
                ? "Generando…"
                : formato === "pdf"
                  ? props.etiquetaPdf
                  : props.etiquetaExcel}
            </span>
          </Button>
        ))}
      </div>
      {motivo && <p className="text-xs text-muted-foreground">{motivo}</p>}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
