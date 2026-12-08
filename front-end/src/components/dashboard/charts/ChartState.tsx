import type { LucideIcon } from "lucide-react";

type ChartStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: "empty" | "error";
};

/** Estado vazio/erro exibido no lugar do gráfico. */
function ChartState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  tone = "empty",
}: ChartStateProps) {
  const toneClasses =
    tone === "error"
      ? "bg-rose-50 text-rose-600"
      : "bg-indigo-50 text-[#4F26E9]";

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="flex h-[300px] w-full flex-col items-center justify-center px-4 py-8 text-center sm:h-[340px]"
    >
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${toneClasses}`}
      >
        <Icon size={23} />
      </span>

      <h4 className="mt-4 text-sm font-bold text-slate-900 sm:text-base">
        {title}
      </h4>

      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 sm:text-sm">
        {description}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-[#4F26E9] bg-white px-4 text-xs font-semibold text-[#4F26E9] transition hover:bg-indigo-50 active:scale-[0.99]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default ChartState;
