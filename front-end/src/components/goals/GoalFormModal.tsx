import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronDown,
  Loader2,
  Target,
} from "lucide-react";

import { formatCurrency, parseCurrencyInput } from "../../lib/currency";
import type { FinancialGoal, GoalFormInput } from "../../types/goal";
import type { TransactionCategory } from "../../types/transaction";
import ModalShell from "../modals/ModalShell";

type GoalFormModalProps = {
  mode: "create" | "edit";
  categories: TransactionCategory[];
  /** Meta em edição. Ausente no modo de cadastro. */
  goal?: FinancialGoal | null;
  onClose: () => void;
  onSubmit: (input: GoalFormInput) => void | Promise<void>;
};

type FormErrors = {
  title?: string;
  maxAmount?: string;
  categoryId?: string;
  startDate?: string;
  endDate?: string;
  form?: string;
};

function fieldClasses(hasError: boolean) {
  return `h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-1 [color-scheme:light] ${
    hasError
      ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500"
      : "border-slate-300 focus:border-[#4F26E9] focus:ring-[#4F26E9]"
  }`;
}

function RequiredMark() {
  return (
    <span aria-hidden="true" className="ml-0.5 text-rose-500">
      *
    </span>
  );
}

type DateFieldProps = {
  id: string;
  label: string;
  value: string;
  min?: string;
  error?: string;
  onChange: (value: string) => void;
};

function DateField({
  id,
  label,
  value,
  min,
  error,
  onChange,
}: DateFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-slate-900">
        {label}
        <RequiredMark />
      </label>

      <div className="relative">
        <input
          id={id}
          name={id}
          type="date"
          value={value}
          min={min}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${fieldClasses(Boolean(error))} pr-10 [&::-webkit-calendar-picker-indicator]:opacity-0`}
        />

        <CalendarDays
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-400"
        />
      </div>

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-rose-500"
        >
          {error}
        </p>
      )}
    </div>
  );
}

function GoalFormModalContent({
  mode,
  categories,
  goal,
  onClose,
  onSubmit,
}: GoalFormModalProps) {
  const isEditing = mode === "edit";

  const formId = useId();
  const titleId = `${formId}-title`;
  const maxAmountId = `${formId}-max-amount`;
  const categoryIdField = `${formId}-category`;
  const startDateId = `${formId}-start-date`;
  const endDateId = `${formId}-end-date`;

  const titleInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(goal?.title ?? "");
  const [maxAmount, setMaxAmount] = useState(goal?.maxAmount ?? 0);
  const [categoryId, setCategoryId] = useState(goal?.category.id ?? "");
  const [startDate, setStartDate] = useState(goal?.startDate ?? "");
  const [endDate, setEndDate] = useState(goal?.endDate ?? "");
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const focusTimer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 0);

    return () => window.clearTimeout(focusTimer);
  }, []);

  function clearError(field: keyof FormErrors) {
    setErrors((currentErrors) => {
      if (!currentErrors[field]) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[field];

      return nextErrors;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: FormErrors = {};

    if (!title.trim()) {
      nextErrors.title = "Informe o título da meta.";
    }

    if (maxAmount <= 0) {
      nextErrors.maxAmount = "Informe um valor maior que zero.";
    }

    if (!categoryId) {
      nextErrors.categoryId = "Selecione uma categoria para a meta.";
    }

    if (!startDate) {
      nextErrors.startDate = "Informe a data de início.";
    }

    if (!endDate) {
      nextErrors.endDate = "Informe a data final.";
    } else if (startDate && endDate < startDate) {
      nextErrors.endDate =
        "A data final deve ser igual ou posterior à data de início.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      if (nextErrors.title) {
        titleInputRef.current?.focus();
      }

      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      await onSubmit({
        title: title.trim(),
        maxAmount,
        categoryId,
        startDate,
        endDate,
      });
    } catch (error) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : "Não foi possível salvar a meta financeira.",
      });
      setIsSubmitting(false);
    }
  }

  return (
    <ModalShell
      isOpen
      size="sm"
      title={isEditing ? "Editar meta financeira" : "Cadastrar meta financeira"}
      description={
        isEditing
          ? "Atualize os dados abaixo para ajustar o limite de gastos da categoria."
          : "Preencha os dados abaixo para definir um limite de gastos para uma categoria."
      }
      icon={<Target size={20} aria-hidden="true" />}
      onClose={onClose}
    >
      <form
        className="mt-6 flex flex-col gap-4"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={titleId}
            className="text-sm font-semibold text-slate-900"
          >
            Título da meta
            <RequiredMark />
          </label>

          <input
            ref={titleInputRef}
            id={titleId}
            name="title"
            type="text"
            autoComplete="off"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              clearError("title");
            }}
            placeholder="Ex: Controle de alimentação mensal"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? `${titleId}-error` : undefined}
            className={fieldClasses(Boolean(errors.title))}
          />

          {errors.title && (
            <p
              id={`${titleId}-error`}
              role="alert"
              className="text-xs font-medium text-rose-500"
            >
              {errors.title}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={maxAmountId}
            className="text-sm font-semibold text-slate-900"
          >
            Valor da meta (Valor máximo a ser gasto)
            <RequiredMark />
          </label>

          <input
            id={maxAmountId}
            name="maxAmount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={maxAmount > 0 ? formatCurrency(maxAmount) : ""}
            onChange={(event) => {
              setMaxAmount(parseCurrencyInput(event.target.value));
              clearError("maxAmount");
            }}
            placeholder="R$ 800,00"
            aria-invalid={Boolean(errors.maxAmount)}
            aria-describedby={
              errors.maxAmount ? `${maxAmountId}-error` : undefined
            }
            className={fieldClasses(Boolean(errors.maxAmount))}
          />

          {errors.maxAmount && (
            <p
              id={`${maxAmountId}-error`}
              role="alert"
              className="text-xs font-medium text-rose-500"
            >
              {errors.maxAmount}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={categoryIdField}
            className="text-sm font-semibold text-slate-900"
          >
            Categoria da meta
            <RequiredMark />
          </label>

          <div className="relative">
            <select
              id={categoryIdField}
              name="categoryId"
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                clearError("categoryId");
              }}
              aria-invalid={Boolean(errors.categoryId)}
              aria-describedby={
                errors.categoryId ? `${categoryIdField}-error` : undefined
              }
              className={`${fieldClasses(Boolean(errors.categoryId))} appearance-none pr-10`}
            >
              <option value="" disabled>
                Selecione uma categoria
              </option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <ChevronDown
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-400"
            />
          </div>

          {errors.categoryId ? (
            <p
              id={`${categoryIdField}-error`}
              role="alert"
              className="text-xs font-medium text-rose-500"
            >
              {errors.categoryId}
            </p>
          ) : categories.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              Nenhuma categoria disponível no momento.
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DateField
            id={startDateId}
            label="Data de início"
            value={startDate}
            error={errors.startDate}
            onChange={(value) => {
              setStartDate(value);
              clearError("startDate");
              clearError("endDate");
            }}
          />

          <DateField
            id={endDateId}
            label="Data final"
            value={endDate}
            min={startDate || undefined}
            error={errors.endDate}
            onChange={(value) => {
              setEndDate(value);
              clearError("endDate");
            }}
          />
        </div>

        {errors.form && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
          >
            <AlertCircle
              size={17}
              aria-hidden="true"
              className="mt-0.5 shrink-0"
            />
            <span>{errors.form}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#4F26E9] px-5 text-sm font-semibold text-white transition hover:bg-[#411DCB] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <Loader2 size={17} aria-hidden="true" className="animate-spin" />
          ) : (
            <Check size={17} aria-hidden="true" />
          )}
          {isSubmitting
            ? "Salvando..."
            : isEditing
              ? "Salvar alterações"
              : "Cadastrar meta"}
        </button>
      </form>
    </ModalShell>
  );
}

/**
 * Formulário compartilhado de cadastro e edição de metas.
 *
 * Os wrappers `CreateGoalModal` e `EditGoalModal` definem o ponto de
 * persistência de cada fluxo e mantêm este componente focado na validação e na
 * experiência de preenchimento.
 */
function GoalFormModal(props: GoalFormModalProps) {
  return <GoalFormModalContent {...props} />;
}

export default GoalFormModal;
