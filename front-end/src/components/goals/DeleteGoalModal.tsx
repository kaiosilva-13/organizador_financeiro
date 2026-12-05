import { useState } from "react";

import { AlertCircle, Loader2, Trash2 } from "lucide-react";

import type { FinancialGoal } from "../../types/goal";
import ModalShell from "../modals/ModalShell";

type DeleteGoalModalProps = {
  isOpen: boolean;
  goal: FinancialGoal | null;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
};

function DeleteGoalModalContent({
  goal,
  onClose,
  onConfirm,
}: Omit<DeleteGoalModalProps, "isOpen"> & { goal: FinancialGoal }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    setIsDeleting(true);
    setError("");

    try {
      // TODO [BACKEND]: Conectar endpoint DELETE /api/goals/:id para remover a meta financeira selecionada do banco de dados.
      await onConfirm();
    } catch (confirmError) {
      setError(
        confirmError instanceof Error
          ? confirmError.message
          : "Não foi possível excluir a meta financeira.",
      );
      setIsDeleting(false);
    }
  }

  return (
    <ModalShell
      isOpen
      size="sm"
      title="Excluir meta financeira?"
      description="Confirme se deseja excluir a meta financeira abaixo."
      icon={<Trash2 size={20} aria-hidden="true" />}
      iconClassName="bg-rose-50 text-rose-600"
      onClose={onClose}
    >
      <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-xs text-slate-500">Meta selecionada</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
          {goal.title}
        </p>
      </div>

      <p className="mt-4 text-xs font-medium text-rose-600">
        Esta ação não pode ser desfeita.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
        >
          <AlertCircle
            size={17}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancelar
        </button>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={isDeleting}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isDeleting ? (
            <Loader2 size={16} aria-hidden="true" className="animate-spin" />
          ) : (
            <Trash2 size={16} aria-hidden="true" />
          )}
          {isDeleting ? "Excluindo..." : "Excluir meta"}
        </button>
      </div>
    </ModalShell>
  );
}

function DeleteGoalModal({
  isOpen,
  goal,
  onClose,
  onConfirm,
}: DeleteGoalModalProps) {
  if (!isOpen || !goal) {
    return null;
  }

  return (
    <DeleteGoalModalContent
      key={goal.id}
      goal={goal}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

export default DeleteGoalModal;
