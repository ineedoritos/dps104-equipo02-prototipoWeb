import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Pill de Forma (igual que Estado en movil): capsula de 12 px en un tinte con su *-ink.
const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        mint: "bg-forma-mint text-forma-mint-ink",
        peach: "bg-forma-peach text-forma-peach-ink",
        rose: "bg-forma-rose text-forma-rose-ink",
        blue: "bg-forma-blue text-forma-blue-ink",
        lilac: "bg-forma-lilac text-forma-lilac-ink",
        neutral: "bg-forma-fill text-forma-muted",
        // Alias heredados de shadcn
        default: "bg-forma-blue text-forma-blue-ink",
        secondary: "bg-forma-fill text-forma-muted",
        destructive: "bg-forma-rose text-forma-rose-ink",
        outline: "bg-forma-fill text-forma-muted",
        ghost: "text-forma-muted",
        link: "text-forma-ink underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
