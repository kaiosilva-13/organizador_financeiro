import Skeleton from "./Skeleton";

type TableSkeletonProps = {
  /** Quantidade de linhas carregadas exibidas. */
  rows?: number;
  /** Quantidade de colunas da tabela real. */
  columns?: number;
  /** Título fixo da seção, quando ele não depende da resposta da API. */
  title?: string;
  /** Subtítulo fixo da seção, quando ele não depende da resposta da API. */
  subtitle?: string;
  showHeader?: boolean;
  showFooter?: boolean;
  /** `pagination` para tabelas paginadas; `info` para rodapés informativos. */
  footerVariant?: "pagination" | "info";
  /** Ponto de quebra em que a tabela real troca para a lista de cartões. */
  breakpoint?: "md" | "lg";
  /** Remove o card externo para uso dentro de um container já existente. */
  embedded?: boolean;
  rounded?: "2xl" | "xl";
  className?: string;
};

const cellWidths = ["w-28", "w-36", "w-20", "w-24", "w-20", "w-28", "w-16"];

/**
 * Skeleton estrutural de tabelas.
 *
 * Reproduz o cabeçalho, as linhas e o rodapé de paginação dos componentes
 * reais de Movimentações, Gastos Fixos, Prestações e Administração. A versão
 * mobile replica a lista em cartões exibida nesses mesmos componentes.
 */
function TableSkeleton({
  rows = 5,
  columns = 5,
  title,
  subtitle,
  showHeader = true,
  showFooter = true,
  footerVariant = "pagination",
  breakpoint = "md",
  embedded = false,
  rounded = "2xl",
  className = "",
}: TableSkeletonProps) {
  const safeRows = Math.max(1, rows);
  const safeColumns = Math.max(1, columns);
  const widths = Array.from(
    { length: safeColumns },
    (_, index) => cellWidths[index % cellWidths.length],
  );

  const content = (
    <div
      role="status"
      aria-label="Carregando registros"
      aria-busy="true"
      className={embedded ? className : ""}
    >
      {showHeader && (
        <header className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {title ? (
              <h2 className="text-base font-bold text-slate-900">{title}</h2>
            ) : (
              <Skeleton className="h-5 w-44 max-w-full" />
            )}

            {subtitle ? (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            ) : (
              <Skeleton className="mt-1 h-3 w-60 max-w-full" />
            )}
          </div>

          <Skeleton className="h-6 w-24 rounded-full" />
        </header>
      )}

      <div
        className={`hidden overflow-x-auto ${
          breakpoint === "lg" ? "lg:block" : "md:block"
        }`}
      >
        <table className="w-full min-w-[760px] border-collapse text-left">
          <caption className="sr-only">Carregando registros</caption>

          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70">
              {Array.from({ length: safeColumns }).map((_, index) => (
                <th
                  key={index}
                  scope="col"
                  className={`px-4 py-3 ${
                    index === safeColumns - 1 ? "text-right" : ""
                  }`}
                >
                  <Skeleton
                    className={`h-3 w-16 ${index === safeColumns - 1 ? "ml-auto" : ""}`}
                  />
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {Array.from({ length: safeRows }).map((_, rowIndex) => (
              <tr
                key={rowIndex}
                className="border-b border-slate-100 last:border-0"
              >
                {widths.map((width, columnIndex) => {
                  const isFirst = columnIndex === 0;
                  const isLast = columnIndex === safeColumns - 1;

                  return (
                    <td
                      key={columnIndex}
                      className={`px-4 py-4 ${isLast ? "text-right" : ""}`}
                    >
                      {isFirst ? (
                        <div className="flex min-w-0 items-center gap-3">
                          <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
                          <Skeleton className="h-4 w-32 max-w-full" />
                        </div>
                      ) : isLast ? (
                        <div className="flex items-center justify-end gap-1">
                          <Skeleton className="h-8 w-8 rounded-lg" />
                          <Skeleton className="h-8 w-8 rounded-lg" />
                        </div>
                      ) : (
                        <Skeleton className={`h-4 ${width}`} />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul
        className={`divide-y divide-slate-100 ${
          breakpoint === "lg" ? "lg:hidden" : "md:hidden"
        }`}
      >
        {Array.from({ length: safeRows }).map((_, rowIndex) => (
          <li key={rowIndex} className="px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <Skeleton className="mt-0.5 h-8 w-8 shrink-0 rounded-lg" />

                <div className="min-w-0 flex-1">
                  <Skeleton className="h-4 w-36 max-w-full" />
                  <Skeleton className="mt-1.5 h-3 w-24 max-w-full" />
                </div>
              </div>

              <Skeleton className="h-4 w-20 shrink-0" />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 pl-11">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-24" />
            </div>
          </li>
        ))}
      </ul>

      {showFooter &&
        (footerVariant === "info" ? (
          <footer className="flex items-start gap-2 border-t border-slate-100 bg-slate-50/40 px-5 py-3.5">
            <Skeleton className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full" />
            <Skeleton className="h-3 w-full max-w-md" />
          </footer>
        ) : (
          <footer className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-3 w-40" />

            <div className="flex items-center justify-center gap-1 sm:justify-end">
              <Skeleton className="h-8 w-20 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-8 w-20 rounded-md" />
            </div>
          </footer>
        ))}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <section
      className={`overflow-hidden ${
        rounded === "xl" ? "rounded-xl" : "rounded-2xl"
      } border border-slate-200 bg-white shadow-sm ${className}`}
    >
      {content}
    </section>
  );
}

export default TableSkeleton;
