import type { ReactNode } from "react";

type DashboardCardProps = {
  title: string;
  /** Complemento curto exibido abaixo do título (ex.: "Todas as contas"). */
  subtitle?: string;
  children: ReactNode;
  /** Ação opcional exibida no canto superior direito do card. */
  action?: ReactNode;
};

function DashboardCard({
  title,
  subtitle,
  children,
  action,
}: DashboardCardProps) {
  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-black">{title}</h3>
          {subtitle && (
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {action}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

export default DashboardCard;
