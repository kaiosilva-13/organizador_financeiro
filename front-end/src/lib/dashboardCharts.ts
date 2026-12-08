import type { CategoryExpensePoint } from "../types/dashboard";

/** Quantidade de meses exibida no gráfico de entradas e saídas. */
export const DASHBOARD_CASHFLOW_MONTHS = 12;

/** Quantidade de meses disponíveis no seletor do gráfico de categorias. */
export const DASHBOARD_MONTH_OPTIONS = 24;

/** Quantidade máxima de barras antes de agrupar o restante em "Outros". */
const MAX_CATEGORY_BARS = 7;

const MONTH_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const SHORT_MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const compactCurrencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

const percentageFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

/** Mês atual no fuso local do navegador, no formato `YYYY-MM`. */
export function getCurrentMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function isValidMonthKey(month: string): boolean {
  return MONTH_KEY_PATTERN.test(month);
}

/** Soma (ou subtrai) meses de uma chave `YYYY-MM` sem sofrer com fuso horário. */
export function addMonths(month: string, amount: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + amount, 1);

  return getCurrentMonthKey(date);
}

/** Meses disponíveis no seletor, do mais recente para o mais antigo. */
export function buildMonthOptions(
  count = DASHBOARD_MONTH_OPTIONS,
  currentMonth = getCurrentMonthKey(),
): string[] {
  return Array.from({ length: count }, (_, index) =>
    addMonths(currentMonth, -index),
  );
}

/** Ex.: `2026-12` -> `dezembro de 2026`. */
export function formatMonthLong(month: string): string {
  if (!isValidMonthKey(month)) {
    return month;
  }

  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1, 1);

  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Ex.: `2026-12` -> `dez/2026`.
 *
 * A variante curta é usada no seletor e no eixo do gráfico de linhas para
 * economizar espaço em telas pequenas.
 */
export function formatMonthShort(month: string): string {
  if (!isValidMonthKey(month)) {
    return month;
  }

  const [year, monthNumber] = month.split("-").map(Number);

  return `${SHORT_MONTHS[monthNumber - 1]}/${year}`;
}

/** Ex.: `2026-12` -> `dez/26`. */
export function formatChartMonth(month: string): string {
  if (!isValidMonthKey(month)) {
    return month;
  }

  const [year, monthNumber] = month.split("-").map(Number);

  return `${SHORT_MONTHS[monthNumber - 1]}/${String(year).slice(-2)}`;
}

/** Valores compactos para os eixos: `R$ 1,2 mil`. */
export function formatCompactCurrency(value: number): string {
  return compactCurrencyFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatPercentage(value: number): string {
  return `${percentageFormatter.format(
    Number.isFinite(value) ? value : 0,
  )}%`;
}

/** Limita rótulos longos do eixo Y sem quebrar o SVG. */
export function truncateLabel(value: string, maxLength = 16): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, Math.max(1, maxLength - 1))}…`;
}

export type CategoryChartDatum = CategoryExpensePoint & {
  /** `true` quando a barra representa a soma das categorias não exibidas. */
  isOthers?: boolean;
};

/**
 * Mantém o gráfico legível: mostra as maiores categorias e soma o restante
 * em uma única barra "Outros". O total do tooltip continua considerando todas
 * as categorias recebidas da API.
 */
export function buildCategoryChartData(
  categories: CategoryExpensePoint[],
  maxBars = MAX_CATEGORY_BARS,
): CategoryChartDatum[] {
  if (categories.length <= maxBars) {
    return categories;
  }

  const visible = categories.slice(0, maxBars - 1);
  const remaining = categories.slice(maxBars - 1);
  const othersAmount = remaining.reduce(
    (total, category) => total + category.amount,
    0,
  );

  return [
    ...visible,
    {
      categoryId: "others",
      name: "Outros",
      color: "#94A3B8",
      amount: othersAmount,
      isOthers: true,
    },
  ];
}
