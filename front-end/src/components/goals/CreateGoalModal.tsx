import type {
  GoalFormInput,
  GoalSpentPreviewInput,
} from "../../types/goal";
import type { TransactionCategory } from "../../types/transaction";
import GoalFormModal from "./GoalFormModal";

type CreateGoalModalProps = {
  isOpen: boolean;
  categories: TransactionCategory[];
  onClose: () => void;
  onSubmit: (input: GoalFormInput) => void | Promise<void>;
  getSpentPreview: (input: GoalSpentPreviewInput) => Promise<number>;
};

/**
 * Cadastro de meta financeira.
 *
 * O formulário compartilhado apenas coleta e valida os dados. A persistência
 * (`POST /api/goals`) é feita por `onSubmit`, definido pela página.
 */
function CreateGoalModal({
  isOpen,
  categories,
  onClose,
  onSubmit,
  getSpentPreview,
}: CreateGoalModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <GoalFormModal
      key="new-goal"
      mode="create"
      categories={categories}
      onClose={onClose}
      onSubmit={onSubmit}
      getSpentPreview={getSpentPreview}
    />
  );
}

export default CreateGoalModal;
