import type { LucideIcon } from "lucide-react";

const TONOS_METRICA = {
  blue: "text-forma-blue-ink",
  mint: "text-forma-mint-ink",
  peach: "text-forma-peach-ink",
  lilac: "text-forma-lilac-ink",
};

/**
 * Metric de Forma, igual que `Metrica` en movil: tarjeta `paper`, sobretitulo,
 * cifra grande con cifras tabulares y una leyenda.
 */
export function Metrica({
  icono: Icono, tono, etiqueta, valor, detalle,
}: {
  icono: LucideIcon;
  tono: keyof typeof TONOS_METRICA;
  etiqueta: string;
  valor: string | number;
  detalle: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl bg-forma-paper p-4">
      <dt className="flex items-center gap-1.5 text-[11px] leading-[14px] font-semibold tracking-[1.3px] text-forma-muted uppercase">
        <Icono aria-hidden="true" size={14} strokeWidth={2} className={TONOS_METRICA[tono]} />
        {etiqueta}
      </dt>
      <dd className="text-[40px] leading-10 font-semibold tracking-[-2.2px] text-forma-ink tabular-nums">{valor}</dd>
      <dd className="text-[13px] leading-[18px] text-forma-muted tabular-nums">{detalle}</dd>
    </div>
  );
}
