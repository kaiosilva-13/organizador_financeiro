import DashboardCard from "../dashboard/DashboardCard";
import CardGridSkeleton from "./CardGridSkeleton";
import ChartSkeleton from "./ChartSkeleton";
import Skeleton from "./Skeleton";

/** Saudação exibida enquanto o perfil e os dados iniciais são carregados. */
export function DashboardGreetingSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="h-8 w-48 max-w-full" />
      <Skeleton className="mt-2 h-4 w-72 max-w-full" />
    </div>
  );
}

/**
 * Estrutura de carregamento da Visão Geral.
 *
 * Reproduz o card da conta, o grid de quatro resumos e os dois gráficos com a
 * mesma geometria dos componentes reais, evitando Cumulative Layout Shift.
 */
function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando visão geral"
    >
      <section className="mt-8">
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-36" />

            <div className="flex items-center gap-1.5">
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-9 w-9 rounded-full" />
              <span className="mx-0.5 h-6 w-px bg-slate-200" />
              <Skeleton className="h-9 w-9 rounded-full" />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-5 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />

              <div className="min-w-0">
                <Skeleton className="h-5 w-40 max-w-full" />
                <Skeleton className="mt-2 h-5 w-24 rounded-full" />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6 sm:text-right">
              <Skeleton className="h-3 w-24 sm:ml-auto" />
              <Skeleton className="mt-1 h-8 w-32 sm:ml-auto" />
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6">
        <CardGridSkeleton cards={4} />
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DashboardCard
          title="Gastos por categoria"
          subtitle="Todas as contas • Consolidado por categoria"
          action={
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <Skeleton className="h-9 w-9" />
              <Skeleton className="h-9 w-[112px]" />
              <Skeleton className="h-9 w-9" />
            </div>
          }
        >
          <div className="mt-4">
            <ChartSkeleton variant="bar" />
          </div>
        </DashboardCard>

        <DashboardCard
          title="Entradas e saídas por mês"
          subtitle="Todas as contas • últimos 12 meses"
        >
          <div className="mt-4">
            <ChartSkeleton variant="line" />
          </div>
        </DashboardCard>
      </section>
    </div>
  );
}

export default DashboardSkeleton;
