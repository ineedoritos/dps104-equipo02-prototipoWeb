"use client";

import { AlertCircle, Inbox, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface EstadoVacioVistaProps {
  titulo: string;
  descripcion: string;
  accion?: React.ReactNode;
}

export function EstadoVacioVista({
  titulo,
  descripcion,
  accion,
}: EstadoVacioVistaProps) {
  return (
    <Card>
      <CardContent className="py-12 text-center space-y-3">
        <Inbox className="h-9 w-9 mx-auto text-muted-foreground" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">{titulo}</p>
          <p className="text-sm text-forma-muted max-w-md mx-auto">
            {descripcion}
          </p>
        </div>
        {accion && <div className="pt-1">{accion}</div>}
      </CardContent>
    </Card>
  );
}

interface EstadoErrorVistaProps {
  titulo?: string;
  mensaje: string;
  alReintentar: () => void;
}

export function EstadoErrorVista({
  titulo = "No se pudo cargar la información",
  mensaje,
  alReintentar,
}: EstadoErrorVistaProps) {
  return (
    <Card className="bg-forma-rose">
      <CardContent className="py-10 text-center space-y-3" role="alert">
        <AlertCircle className="h-9 w-9 mx-auto text-forma-rose-ink" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">{titulo}</p>
          <p className="text-sm text-forma-muted max-w-md mx-auto">
            {mensaje}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={alReintentar}
          className="gap-2"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Reintentar</span>
        </Button>
      </CardContent>
    </Card>
  );
}
