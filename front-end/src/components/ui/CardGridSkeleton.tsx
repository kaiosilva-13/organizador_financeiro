import Skeleton from "./Skeleton";

type CardGridSkeletonProps = {
  /** Quantidade de cards exibidos durante o carregamento. */
  cards?: number;
  className?: string;
  /** Classes de grid que devem espelhar o layout real. */
  columnsClassName?: string;
};

/**
 * Grade de cards de resumo financeiro.
 *
 * Replica a estrutura dos cards de indicadores (título, ícone, valor em
 * destaque e legenda) usada no Dashboard e em outras visões gerais.
 */
function CardGridSkeleton({
  cards = 4,
  className = "",
  columnsClassName = "md:grid-cols-2 lg:grid-cols-4",
}: CardGridSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Carregando indicadores financeiros"
      className={`grid grid-cols-1 gap-4 ${columnsClassName} ${className}`}
    >
      {Array.from({ length: cards }).map((_, index) => (
        <article
          key={index}
          className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-10 w-10 rounded-xl" />
          </div>

          <Skeleton className="mt-4 h-8 w-32" />

          <div className="mt-2 space-y-1.5">
            <Skeleton className="h-3 w-full max-w-[220px]" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </article>
      ))}
    </div>
  );
}

/**
 * Skeleton do card superior de uma compra parcelada.
 *
 * Mantém a mesma altura, paddings e grid de cinco indicadores do
 * `PurchaseSummaryCard`, para que a troca pelo conteúdo real não desloque a
 * tabela de prestações abaixo.
 */
export function PurchaseSummarySkeleton() {
  return (
    <section
      role="status"
      aria-label="Carregando compra selecionada"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Skeleton className="h-6 w-48 max-w-full" />
            <Skeleton className="h-6 w-56 max-w-full rounded-md" />
          </div>

          <Skeleton className="mt-2 h-4 w-2/3 max-w-sm" />
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-slate-100 pt-5 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="min-w-0">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-2 h-6 w-24 max-w-full" />
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Skeleton da faixa de saldos das contas usado em Gastos Fixos.
 *
 * Replica o cabeçalho e o grid de mini cards horizontais exibidos após o
 * carregamento de `GET /accounts`.
 */
export function AccountBalancesSkeleton({ accounts = 3 }: { accounts?: number }) {
  return (
    <section
      role="status"
      aria-label="Carregando saldos das contas"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Skeleton className="mt-0.5 h-9 w-9 rounded-lg" />

          <div>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="mt-1.5 h-3 w-64 max-w-full" />
          </div>
        </div>

        <Skeleton className="h-6 w-20 rounded-full" />
      </header>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: accounts }).map((_, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />

              <div className="min-w-0">
                <Skeleton className="h-3.5 w-28 max-w-full" />
                <Skeleton className="mt-1.5 h-2.5 w-20" />
              </div>
            </div>

            <div className="shrink-0 text-right">
              <Skeleton className="ml-auto h-2.5 w-10" />
              <Skeleton className="mt-1.5 h-4 w-20" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default CardGridSkeleton;
