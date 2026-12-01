import DashboardCard from "../dashboard/DashboardCard";
import CardGridSkeleton from "./CardGridSkeleton";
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

type DashboardListCardSkeletonProps = {
  title: string;
  withProgress?: boolean;
};

function DashboardListCardSkeleton({
  title,
  withProgress = false,
}: DashboardListCardSkeletonProps) {
  return (
    <DashboardCard title={title}>
      <ul className="mt-4 flex flex-col gap-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <li
            key={index}
            className={
              withProgress
                ? "flex flex-col gap-1.5"
                : "flex items-center justify-between gap-3"
            }
          >
            {withProgress ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-32 max-w-[55%]" />
                  <Skeleton className="h-4 w-10 shrink-0" />
                </div>

                <Skeleton className="h-1.5 w-full rounded-full" />
              </>
            ) : (
              <>
                <Skeleton className="h-4 w-36 max-w-[60%]" />
                <Skeleton className="h-4 w-20 shrink-0" />
              </>
            )}
          </li>
        ))}
      </ul>
    </DashboardCard>
  );
}

/**
 * Estrutura de carregamento da Visão Geral.
 *
 * Reproduz o card da conta, o grid de quatro resumos e os quatro cards
 * inferiores com a mesma geometria dos componentes reais.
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

      <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <DashboardListCardSkeleton title="Controle de compras" />
        <DashboardListCardSkeleton title="Gastos por categoria" />
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <DashboardListCardSkeleton title="Movimentações recentes" />
        <DashboardListCardSkeleton title="Metas financeiras" withProgress />
      </section>
    </div>
  );
}

export default DashboardSkeleton;
