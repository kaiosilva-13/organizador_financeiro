import { useMemo } from "react";

import { useReducedMotion } from "framer-motion";
import { ChartLine } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { formatCurrency } from "../../../lib/currency";
import {
  DASHBOARD_CASHFLOW_MONTHS,
  formatChartMonth,
  formatCompactCurrency,
  formatMonthLong,
} from "../../../lib/dashboardCharts";
import type {
  MonthlyCashflow,
  MonthlyCashflowPoint,
} from "../../../types/dashboard";
import ChartSkeleton from "../../ui/ChartSkeleton";
import DashboardCard from "../DashboardCard";
import ChartState from "./ChartState";

const INCOME_COLOR = "#059669";
const EXPENSE_COLOR = "#E11D48";

type MonthlyCashflowChartProps = {
  data: MonthlyCashflow | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
};

function CashflowTooltip({
  active,
  payload,
}: Partial<TooltipContentProps<number, string>>) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = payload[0]?.payload as MonthlyCashflowPoint | undefined;

  if (!point) {
    return null;
  }

  const isPositive = point.net >= 0;

  return (
    <div className="min-w-[205px] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <p className="text-xs font-semibold text-slate-500 first-letter:uppercase">
        {formatMonthLong(point.month)}
      </p>

      <div className="mt-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-slate-500">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: INCOME_COLOR }}
            />
            Entradas
          </span>
          <span className="font-semibold text-slate-700">
            {formatCurrency(point.income)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-slate-500">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: EXPENSE_COLOR }}
            />
            Saídas
          </span>
          <span className="font-semibold text-slate-700">
            {formatCurrency(point.expenses)}
          </span>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-4 border-t border-slate-100 pt-2.5 text-xs">
        <span className="font-medium text-slate-500">Resultado do mês</span>
        <span
          className={`font-bold ${
            isPositive ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          {formatCurrency(point.net)}
        </span>
      </div>
    </div>
  );
}

/**
 * Gráfico de linhas com entradas e saídas mensais.
 *
 * O período padrão é de 12 meses e o consolidado inclui todas as contas do
 * usuário. O contrato do endpoint está documentado em `lib/dashboardApi.ts`.
 */
function MonthlyCashflowChart({
  data,
  isLoading,
  error,
  onRetry,
}: MonthlyCashflowChartProps) {
  const shouldReduceMotion = useReducedMotion();
  const months = data?.months;
  const hasData = Boolean(
    months?.some((point) => point.income > 0 || point.expenses > 0),
  );

  const totals = useMemo(
    () =>
      (months ?? []).reduce(
        (accumulator, point) => ({
          income: accumulator.income + point.income,
          expenses: accumulator.expenses + point.expenses,
        }),
        { income: 0, expenses: 0 },
      ),
    [months],
  );

  const periodLabel = `últimos ${DASHBOARD_CASHFLOW_MONTHS} meses`;

  return (
    <DashboardCard
      title="Entradas e saídas por mês"
      subtitle={`Todas as contas • ${periodLabel}`}
    >
      {isLoading ? (
        <div className="mt-4">
          <ChartSkeleton variant="line" />
        </div>
      ) : error ? (
        <ChartState
          icon={ChartLine}
          tone="error"
          title="Não foi possível carregar as movimentações"
          description="Tente novamente em instantes para consultar a evolução mensal."
          actionLabel="Tentar novamente"
          onAction={onRetry}
        />
      ) : !hasData ? (
        <ChartState
          icon={ChartLine}
          title="Sem movimentações no período"
          description="Não há entradas ou saídas registradas nas suas contas nos últimos 12 meses."
        />
      ) : (
        <figure
          className="mt-4 min-w-0"
          aria-label={`Entradas e saídas por mês nos ${periodLabel}`}
        >
          <div className="h-[300px] w-full min-w-0 sm:h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={months ?? []}
                margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
                accessibilityLayer
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="month"
                  tickFormatter={formatChartMonth}
                  interval="preserveStartEnd"
                  minTickGap={18}
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />

                <YAxis
                  width={66}
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                  tickLine={false}
                  axisLine={false}
                />

                {/*
                  Sem `allowEscapeViewBox`: o Recharts mantém o tooltip dentro
                  da área do gráfico. Perto da borda direita (ex.: dezembro),
                  ele passa a abrir para a esquerda em vez de estourar a
                  largura da página e exigir rolagem horizontal.
                */}
                <Tooltip
                  content={<CashflowTooltip />}
                  cursor={{
                    stroke: "#CBD5E1",
                    strokeWidth: 1,
                    strokeDasharray: "4 4",
                  }}
                  isAnimationActive={false}
                />

                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{
                    fontSize: 12,
                    color: "#475569",
                    paddingTop: 8,
                  }}
                />

                <Line
                  type="linear"
                  dataKey="income"
                  name="Entradas"
                  stroke={INCOME_COLOR}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2 }}
                  isAnimationActive={!shouldReduceMotion}
                  animationDuration={500}
                />

                <Line
                  type="linear"
                  dataKey="expenses"
                  name="Saídas"
                  stroke={EXPENSE_COLOR}
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2 }}
                  isAnimationActive={!shouldReduceMotion}
                  animationDuration={500}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <figcaption className="sr-only">
            Entradas e saídas por mês nos {periodLabel}. Total de entradas:{" "}
            {formatCurrency(totals.income)}. Total de saídas:{" "}
            {formatCurrency(totals.expenses)}.
          </figcaption>
        </figure>
      )}
    </DashboardCard>
  );
}

export default MonthlyCashflowChart;
