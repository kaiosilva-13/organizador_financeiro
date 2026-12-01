import type { HTMLAttributes } from "react";

type SkeletonTone = "light" | "dark";

type SkeletonProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * `light` para superfícies claras (cards, tabelas e páginas).
   * `dark` para elementos sobre a barra de navegação escura.
   */
  tone?: SkeletonTone;
};

const toneClasses: Record<SkeletonTone, string> = {
  light: "bg-slate-200/80",
  dark: "bg-white/20",
};

/**
 * Primitivo base dos Skeleton Screens.
 *
 * A geometria (largura, altura e arredondamento) é controlada por `className`
 * para que cada skeleton replique exatamente o elemento real que substitui,
 * evitando Cumulative Layout Shift (CLS).
 */
function Skeleton({
  tone = "light",
  className = "",
  ...props
}: SkeletonProps) {
  // Evita conflito de utilitários do Tailwind: se o consumidor já informou um
  // arredondamento (ex.: `rounded-full`), o padrão `rounded-md` é omitido.
  const hasCustomRadius = /(?:^|\s)rounded(?:-|$)/.test(className);

  return (
    <div
      aria-hidden="true"
      className={`animate-pulse ${
        hasCustomRadius ? "" : "rounded-md"
      } ${toneClasses[tone]} ${className}`}
      {...props}
    />
  );
}

export default Skeleton;
