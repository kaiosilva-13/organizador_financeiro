import { useMemo } from "react";

import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Tag } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { formatCurrency } from "../../../lib/currency";
import {
  addMonths,
  buildCategoryChartData,
  buildMonthOptions,
  formatCompactCurrency,
  formatMonthLong,
  formatMonthShort,
  formatPercentage,
  getCurrentMonthKey,
  truncateLabel,
  type CategoryChartDatum,
} from "../../../lib/dashboardCharts";
import type { ExpensesByCategory } from "../../../types/dashboard";
import ChartSkeleton from "../../ui/ChartSkeleton";
import DashboardCard from "../DashboardCard";
import ChartState from "./ChartState";

type ExpensesByCategoryChartProps = {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  data: ExpensesByCategory | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
};

type CategoryTooltipProps = Partial<TooltipContentProps<number, string>> & {
  totalExpenses: number;
};

function CategoryTooltip({
  active,
  payload,
  totalExpenses,
}: CategoryTooltipProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const datum = payload[0]?.payload as CategoryChartDatum | undefined;

  if (!datum) {
    return null;
  }

  const percentage =
    totalExpenses > 0 ? (datum.amount / totalExpenses) * 100 : 0;

  return (
    <div className="min-w-[190px] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: datum.color }}
        />
        <p className="truncate text-xs font-semibold text-slate-700">
          {datum.name}
        </p>
      </div>

      <p className="mt-2 text-base font-bold text-slate-900">
        {formatCurrency(datum.amount)}
      </p>

      <p className="mt-0.5 text-[11px] font-medium text-slate-400">
        {formatPercentage(percentage)} das despesas do mês
      </p>

      {datum.isOthers && (
        <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
          Soma das categorias que não couberam no gráfico.
        </p>
      )}
    </div>
  );
}

type MonthNavigatorProps = {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  options: string[];
};

function MonthNavigator({
  selectedMonth,
  onMonthChange,
  options,
}: MonthNavigatorProps) {
  const currentMonth = getCurrentMonthKey();
  const previousMonth = addMonths(selectedMonth, -1);
  const nextMonth = addMonths(selectedMonth, 1);
  const oldestMonth = options[options.length - 1] ?? selectedMonth;
  const canGoPrevious = previousMonth >= oldestMonth;
  const canGoNext = nextMonth <= currentMonth;

  const buttonClasses =
    "flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-[#4F26E9] hover:bg-indigo-50 hover:text-[#4F26E9] focus-visible:ring-2 focus-visible:ring-[#4F26E9] focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:border-slate-100 disabled:text-slate-300 disabled:hover:bg-transparent";

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onMonthChange(previousMonth)}
        disabled={!canGoPrevious}
        aria-label="Mês anterior"
        title="Mês anterior"
        className={buttonClasses}
      >
        <ChevronLeft size={16} />
      </button>

      <label htmlFor="expenses-month" className="sr-only">
        Mês dos gastos por categoria
      </label>

      <select
        id="expenses-month"
        value={selectedMonth}
        onChange={(event) => onMonthChange(event.target.value)}
        className="h-9 w-[112px] rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-600 transition focus:border-[#4F26E9] focus:ring-2 focus:ring-[#4F26E9]/20 focus:outline-none"
      >
        {options.map((month) => (
          <option key={month} value={month}>
            {formatMonthShort(month)}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={() => onMonthChange(nextMonth)}
        disabled={!canGoNext}
        aria-label="Próximo mês"
        title={canGoNext ? "Próximo mês" : "Não há meses futuros"}
        className={buttonClasses}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

/**
 * Gráfico de barras horizontais com os gastos do mês por categoria.
 *
 * O gráfico é consolidado de todas as contas do usuário. A busca acontece no
 * Dashboard (via `useDashboardCharts`) e o endpoint esperado está documentado
 * em `lib/dashboardApi.ts`.
 */
function ExpensesByCategoryChart({
  selectedMonth,
  onMonthChange,
  data,
  isLoading,
  error,
  onRetry,
}: ExpensesByCategoryChartProps) {
  const shouldReduceMotion = useReducedMotion();
  const monthOptions = useMemo(() => buildMonthOptions(), []);
  const chartData = useMemo(
    () => buildCategoryChartData(data?.categories ?? []),
    [data],
  );
  const totalExpenses =
    data?.totalExpenses ??
    chartData.reduce((total, category) => total + category.amount, 0);

  const subtitle = data
    ? `Todas as contas • Total no mês: ${formatCurrency(totalExpenses)}`
    : "Todas as contas • Consolidado por categoria";

  const hasData = Boolean(data && data.categories.length > 0);
  const monthLabel = formatMonthLong(selectedMonth);

  return (
    <DashboardCard
      title="Gastos por categoria"
      subtitle={subtitle}
      action={
        <MonthNavigator
          selectedMonth={selectedMonth}
          onMonthChange={onMonthChange}
          options={monthOptions}
        />
      }
    >
      {isLoading ? (
        <div className="mt-4">
          <ChartSkeleton variant="bar" />
        </div>
      ) : error ? (
        <ChartState
          icon={Tag}
          tone="error"
          title="Não foi possível carregar os gastos"
          description="Tente novamente em instantes para consultar as despesas por categoria."
          actionLabel="Tentar novamente"
          onAction={onRetry}
        />
      ) : !hasData ? (
        <ChartState
          icon={Tag}
          title={`Sem despesas em ${monthLabel}`}
          description="Não há gastos registrados nas suas contas nesse mês. Escolha outro mês para consultar."
        />
      ) : (
        <figure
          className="mt-4 min-w-0"
          aria-label={`Gastos por categoria em ${monthLabel}`}
        >
          <div className="h-[300px] w-full min-w-0 sm:h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 12, bottom: 4, left: 0 }}
                barCategoryGap="22%"
                accessibilityLayer
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                />

                <XAxis
                  type="number"
                  domain={[0, "auto"]}
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={18}
                  tickCount={4}
                />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={98}
                  tickFormatter={(value) => truncateLabel(String(value), 14)}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickLine={false}
                  axisLine={false}
                />

                {/*
                  Sem `allowEscapeViewBox`: o tooltip é contido na área do
                  gráfico, evitando overflow horizontal ao passar o mouse nas
                  barras mais longas.
                */}
                <Tooltip
                  content={<CategoryTooltip totalExpenses={totalExpenses} />}
                  cursor={{ fill: "rgba(79, 38, 233, 0.06)" }}
                  isAnimationActive={false}
                />

                <Bar
                  dataKey="amount"
                  name="Gastos"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={26}
                  isAnimationActive={!shouldReduceMotion}
                  animationDuration={450}
                >
                  {chartData.map((category) => (
                    <Cell key={category.categoryId} fill={category.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <figcaption className="sr-only">
            Gastos por categoria em {monthLabel}. Total de{" "}
            {formatCurrency(totalExpenses)}.{" "}
            {chartData
              .map(
                (category) =>
                  `${category.name}: ${formatCurrency(category.amount)}`,
              )
              .join(". ")}
            .
          </figcaption>
        </figure>
      )}
    </DashboardCard>
  );
}

export default ExpensesByCategoryChart;
