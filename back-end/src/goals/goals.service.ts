import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, IsNull, Repository } from 'typeorm';
import { Categoria } from '../categories/category.entity';
import { CreateGoalDto } from './dto/create-goal.dto';
import { GoalSpentPreviewQueryDto } from './dto/goal-spent-preview-query.dto';
import { UpdateGoalDto } from './dto/update-goal.dto';
import { MetaFinanceira } from './goal.entity';

const FALLBACK_COLOR = '#475569';

/** Só despesas contam para o limite de uma meta. */
const EXPENSE_TYPE = 'DESPESA';

/**
 * Soma das despesas da categoria da meta (`mf`) dentro do período dela.
 *
 * `data_transacao` é TIMESTAMP no banco; o CAST para DATE faz o último dia do
 * período entrar por inteiro (um lançamento de `2026-12-31 15:00` conta numa
 * meta que termina em `2026-12-31`).
 */
const SPENT_BY_GOAL_SQL = `
  COALESCE((
    SELECT SUM(m.valor)
    FROM movimentacao m
    WHERE m.id_usuario = mf.id_usuario
      AND m.id_categoria = mf.id_categoria
      AND m.tipo = '${EXPENSE_TYPE}'
      AND CAST(m.data_transacao AS DATE) BETWEEN mf.data_inicio AND mf.data_fim
  ), 0)
`;

function assertValidDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new BadRequestException('Informe uma data válida.');
  }
}

/**
 * Valida as datas e a ordem entre elas. Não existe regra de "não pode ser
 * anterior a hoje" aqui de propósito: o servidor roda em UTC e o usuário no
 * horário de Brasília, então à noite "hoje" do usuário já seria "ontem" para o
 * servidor. Essa conferência de UX continua no formulário.
 */
function assertValidPeriod(startDate: string, endDate: string) {
  assertValidDate(startDate);
  assertValidDate(endDate);

  // `YYYY-MM-DD` ordena corretamente como texto.
  if (endDate < startDate) {
    throw new BadRequestException(
      'A data final deve ser igual ou posterior à data de início.',
    );
  }
}

@Injectable()
export class GoalsService {
  constructor(
    @InjectRepository(MetaFinanceira)
    private readonly goalsRepository: Repository<MetaFinanceira>,
    @InjectRepository(Categoria)
    private readonly categoriesRepository: Repository<Categoria>,
    private readonly dataSource: DataSource,
  ) {}

  // ---------------------------------------------------------------------------
  // CRUD
  // ---------------------------------------------------------------------------

  async findAll(userId: number) {
    const goals = await this.goalsRepository.find({
      where: { idUsuario: userId },
      order: { id: 'ASC' },
    });

    return this.toResponses(goals);
  }

  async create(userId: number, dto: CreateGoalDto) {
    assertValidPeriod(dto.startDate, dto.endDate);
    await this.assertCategoryAvailable(userId, dto.categoryId);

    const saved = await this.dataSource.transaction(async (manager) => {
      const { id } = await manager.save(
        manager.create(MetaFinanceira, {
          idUsuario: userId,
          idCategoria: dto.categoryId,
          titulo: dto.title,
          valor: dto.maxAmount.toFixed(2),
          dataInicio: dto.startDate,
          dataFim: dto.endDate,
        }),
      );

      // Despesas já lançadas no período (inclusive anteriores ao cadastro da
      // meta) entram no valor gasto desde o primeiro momento.
      await this.recalculateGoal(manager, userId, id);

      return manager.findOneOrFail(MetaFinanceira, { where: { id } });
    });

    return (await this.toResponses([saved]))[0];
  }

  async update(userId: number, id: number, dto: UpdateGoalDto) {
    assertValidPeriod(dto.startDate, dto.endDate);
    await this.assertCategoryAvailable(userId, dto.categoryId);

    const saved = await this.dataSource.transaction(async (manager) => {
      const existing = await manager.findOne(MetaFinanceira, {
        where: { id, idUsuario: userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!existing) {
        throw new NotFoundException('Meta financeira não encontrada.');
      }

      existing.titulo = dto.title;
      existing.valor = dto.maxAmount.toFixed(2);
      existing.idCategoria = dto.categoryId;
      existing.dataInicio = dto.startDate;
      existing.dataFim = dto.endDate;

      await manager.save(existing);

      // Categoria e período podem ter mudado: o valor gasto precisa ser
      // refeito. O campo `status` é regenerado pelo banco.
      await this.recalculateGoal(manager, userId, id);

      return manager.findOneOrFail(MetaFinanceira, { where: { id } });
    });

    return (await this.toResponses([saved]))[0];
  }

  async remove(userId: number, id: number) {
    const result = await this.goalsRepository.delete({
      id,
      idUsuario: userId,
    });

    if (!result.affected) {
      throw new NotFoundException('Meta financeira não encontrada.');
    }

    return { message: 'Meta financeira removida com sucesso.' };
  }

  /**
   * Prévia do formulário: quanto já foi gasto na categoria/período informados,
   * antes de a meta existir (ou enquanto ela está sendo editada).
   */
  async getSpentPreview(userId: number, query: GoalSpentPreviewQueryDto) {
    assertValidPeriod(query.startDate, query.endDate);
    await this.assertCategoryAvailable(userId, query.categoryId);

    const [row] = (await this.dataSource.query(
      `
        SELECT COALESCE(SUM(m.valor), 0) AS total
        FROM movimentacao m
        WHERE m.id_usuario = $1
          AND m.id_categoria = $2
          AND m.tipo = '${EXPENSE_TYPE}'
          AND CAST(m.data_transacao AS DATE) BETWEEN $3::date AND $4::date
      `,
      [userId, query.categoryId, query.startDate, query.endDate],
    )) as Array<{ total: string }>;

    return { spentAmount: Number(row?.total ?? 0) };
  }

  // ---------------------------------------------------------------------------
  // Recálculo do valor gasto
  //
  // Chamado por quem altera despesas (movimentações, gastos fixos, compras
  // parceladas e exclusão de contas), SEMPRE com o `manager` da transação em
  // andamento: se a operação for desfeita, o valor da meta também é.
  // ---------------------------------------------------------------------------

  /**
   * Refaz o `valor_gasto` de todas as metas do usuário nas categorias dadas.
   *
   * Equivale a: buscar as metas da categoria, somar as despesas de cada uma no
   * seu período e gravar o resultado, só que em um único `UPDATE`, o que evita
   * corrida entre requisições simultâneas. Metas de outras categorias não são
   * tocadas.
   */
  async recalculateByCategories(
    manager: EntityManager,
    userId: number,
    categoryIds: number[],
  ): Promise<void> {
    const ids = [...new Set(categoryIds)];

    if (ids.length === 0) {
      return;
    }

    await manager.query(
      `
        UPDATE meta_financeira mf
        SET valor_gasto = ${SPENT_BY_GOAL_SQL}
        WHERE mf.id_usuario = $1
          AND mf.id_categoria = ANY($2::int[])
      `,
      [userId, ids],
    );
  }

  /** Refaz o `valor_gasto` de uma única meta (cadastro e edição). */
  async recalculateGoal(
    manager: EntityManager,
    userId: number,
    goalId: number,
  ): Promise<void> {
    await manager.query(
      `
        UPDATE meta_financeira mf
        SET valor_gasto = ${SPENT_BY_GOAL_SQL}
        WHERE mf.id = $1
          AND mf.id_usuario = $2
      `,
      [goalId, userId],
    );
  }

  // ---------------------------------------------------------------------------
  // Auxiliares
  // ---------------------------------------------------------------------------

  /** A categoria deve ser do usuário ou uma categoria padrão do sistema. */
  private async assertCategoryAvailable(userId: number, categoryId: number) {
    const category = await this.categoriesRepository.findOne({
      where: [
        { id: categoryId, idUsuario: userId },
        { id: categoryId, idUsuario: IsNull() },
      ],
    });

    if (!category) {
      throw new BadRequestException('Categoria inválida.');
    }
  }

  private async toResponses(goals: MetaFinanceira[]) {
    if (goals.length === 0) {
      return [];
    }

    const categories = await this.categoriesRepository.find({
      where: { id: In([...new Set(goals.map((goal) => goal.idCategoria))]) },
    });
    const categoriesById = new Map(
      categories.map((category) => [category.id, category]),
    );

    return goals.map((goal) => {
      const category = categoriesById.get(goal.idCategoria);

      return {
        id: String(goal.id),
        title: goal.titulo,
        maxAmount: Number(goal.valor),
        category: {
          id: String(goal.idCategoria),
          name: category?.nome ?? 'Sem categoria',
          color: category?.cor ?? FALLBACK_COLOR,
        },
        // `YYYY-MM-DD`, sem deslocamento de fuso horário.
        startDate: goal.dataInicio,
        endDate: goal.dataFim,
        spentAmount: Number(goal.valorGasto),
      };
    });
  }
}
