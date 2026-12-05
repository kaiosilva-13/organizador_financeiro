import type {
  FinancialGoal,
  GoalFormInput,
  GoalSpentPreviewInput,
} from "../../types/goal";
import type { TransactionCategory } from "../../types/transaction";
import GoalFormModal from "./GoalFormModal";

type EditGoalModalProps = {
  isOpen: boolean;
  goal: FinancialGoal | null;
  categories: TransactionCategory[];
  onClose: () => void;
  onSubmit: (input: GoalFormInput) => void | Promise<void>;
  getSpentPreview: (input: GoalSpentPreviewInput) => Promise<number>;
};

/**
 * Edição de meta financeira.
 *
 * O formulário é o mesmo do cadastro, porém inicia preenchido com a meta
 * selecionada e reutiliza as categorias carregadas pela página.
 */
function EditGoalModal({
  isOpen,
  goal,
  categories,
  onClose,
  onSubmit,
  getSpentPreview,
}: EditGoalModalProps) {
  // TODO [BACKEND]: Conectar endpoint PUT /api/goals/:id (ou PATCH) para atualizar título, valor máximo, categoria e datas de vigência da meta no banco de dados.
  if (!isOpen || !goal) {
    return null;
  }

  return (
    <GoalFormModal
      // Reinicia o formulário ao alternar entre metas diferentes.
      key={goal.id}
      mode="edit"
      goal={goal}
      categories={categories}
      onClose={onClose}
      onSubmit={onSubmit}
      getSpentPreview={getSpentPreview}
    />
  );
}

export default EditGoalModal;
