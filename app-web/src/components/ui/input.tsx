import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        // Field de Forma (igual que CampoTexto en movil): relleno tonal sin borde;
        // al enfocar pasa a paper con borde line-strong y anillo focus de 2 px.
        "min-h-12 w-full min-w-0 rounded-lg border border-forma-fill bg-forma-fill px-4 py-2 text-base text-forma-ink transition-colors outline-none placeholder:text-forma-muted file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground hover:bg-forma-fill-hover focus-visible:border-forma-line-strong focus-visible:bg-forma-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forma-focus disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-42 aria-invalid:border-forma-rose-ink aria-invalid:bg-forma-rose",
        className
      )}
      {...props}
    />
  )
}

export { Input }
