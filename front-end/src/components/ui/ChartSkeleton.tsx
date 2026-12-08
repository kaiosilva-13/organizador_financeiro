import Skeleton from "./Skeleton";

type ChartSkeletonVariant = "bar" | "line";

type ChartSkeletonProps = {
  variant: ChartSkeletonVariant;
};

const BAR_WIDTHS = ["92%", "78%", "66%", "54%", "42%", "31%", "22%"];

/** Placeholder com a geometria dos gráficos para evitar layout shift. */
function BarChartSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-[300px] w-full flex-col justify-center gap-4 px-1 sm:h-[340px]"
    >
      {BAR_WIDTHS.map((width, index) => (
        <div key={width} className="flex items-center gap-3">
          <Skeleton className="h-3.5 w-16 shrink-0" />
          <div className="min-w-0 flex-1">
            <Skeleton
              className="h-5 rounded-r-full"
              style={{ width }}
              data-index={index}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function LineChartSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-[300px] w-full flex-col justify-end sm:h-[340px]"
    >
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-slate-100 bg-slate-50/40">
        <div className="absolute inset-0 flex flex-col justify-between p-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-px w-full" />
          ))}
        </div>

        <svg
          viewBox="0 0 600 240"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[78%] w-full animate-pulse text-slate-300"
        >
          <path
            d="M 12 176 L 108 142 L 204 160 L 300 104 L 396 128 L 492 70 L 588 88"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M 12 198 L 108 180 L 204 190 L 300 150 L 396 166 L 492 132 L 588 148"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="7 5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            opacity="0.65"
          />
        </svg>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 px-1">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-2.5 w-8" />
        ))}
      </div>
    </div>
  );
}

/** Skeleton do corpo dos gráficos; o cabeçalho do card permanece visível. */
function ChartSkeleton({ variant }: ChartSkeletonProps) {
  return variant === "bar" ? <BarChartSkeleton /> : <LineChartSkeleton />;
}

export default ChartSkeleton;
