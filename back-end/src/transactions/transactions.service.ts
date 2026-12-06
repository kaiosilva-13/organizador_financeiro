import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, IsNull, Repository } from 'typeorm';
import { ContaFinanceira } from '../accounts/account.entity';
import { Categoria } from '../categories/category.entity';
import { GoalsService } from '../goals/goals.service';
import { StorageService } from '../storage/storage.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { ListTransactionsQueryDto } from './dto/list-transactions-query.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { UploadedReceiptFile, validateReceiptFile } from './receipt';
import { Movimentacao } from './transaction.entity';

const TYPE_TO_DB = { income: 'RECEITA', expense: 'DESPESA' } as const;

const EXPENSE_DB_TYPE = TYPE_TO_DB.expense;

const INSUFFICIENT_BALANCE_MESSAGE =
  'Saldo insuficiente na conta para realizar esta movimentação.';

const ACCENTED = 'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ';
const UNACCENTED = 'aaaaaeeeeiiiiooooouuuucaaaaaeeeeiiiiooooouuuuc';

function toCents(value: number | string): number {
  return Math.round(Number(value) * 100);
}

function signedCents(tipo: string, value: number | string): number {
  const cents = toCents(value);

  return tipo === TYPE_TO_DB.income ? cents : -cents;
}

function assertValidDate(date: string | undefined) {
  if (!date) {
    return;
  }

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

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Movimentacao)
    private readonly transactionsRepository: Repository<Movimentacao>,
    @InjectRepository(ContaFinanceira)
    private readonly accountsRepository: Repository<ContaFinanceira>,
    @InjectRepository(Categoria)
    private readonly categoriesRepository: Repository<Categoria>,
    private readonly storageService: StorageService,
    private readonly dataSource: DataSource,
    private readonly goalsService: GoalsService,
  ) {}

  async findAll(userId: number, query: ListTransactionsQueryDto) {
    const { accountId, page, limit } = query;

    assertValidDate(query.startDate);
    assertValidDate(query.endDate);

    await this.findAccountOrFail(userId, accountId);

    const qb = this.transactionsRepository
      .createQueryBuilder('m')
      .where('m.idUsuario = :userId', { userId })
      .andWhere('m.idContaFinanceira = :accountId', { accountId });

    const normalizedSearch = normalizeSearch(query.search ?? '');
    const hasFilters =
      Boolean(normalizedSearch) ||
      Boolean(query.startDate) ||
      Boolean(query.endDate) ||
      query.minAmount !== undefined ||
      query.maxAmount !== undefined ||
      query.categoryId !== undefined;

    const accountTotal = hasFilters ? await qb.clone().getCount() : null;

    if (normalizedSearch) {
      qb.andWhere(
        `LOWER(TRANSLATE(COALESCE(NULLIF(m.titulo, ''), m.descricao), '${ACCENTED}', '${UNACCENTED}')) LIKE :search ESCAPE '\\'`,
        { search: `%${escapeLike(normalizedSearch)}%` },
      );
    }

    if (query.startDate) {
      qb.andWhere('CAST(m.dataTransacao AS DATE) >= :startDate', {
        startDate: query.startDate,
      });
    }

    if (query.endDate) {
      qb.andWhere('CAST(m.dataTransacao AS DATE) <= :endDate', {
        endDate: query.endDate,
      });
    }

    if (query.minAmount !== undefined) {
      qb.andWhere('m.valor >= :minAmount', { minAmount: query.minAmount });
    }

    if (query.maxAmount !== undefined) {
      qb.andWhere('m.valor <= :maxAmount', { maxAmount: query.maxAmount });
    }

    if (query.categoryId !== undefined) {
      qb.andWhere('m.idCategoria = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    const [rows, total] = await qb
      .orderBy('m.dataTransacao', 'DESC')
      .addOrderBy('m.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const items = await Promise.all(rows.map((row) => this.toResponse(row)));

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      accountTotal: accountTotal ?? total,
    };
  }

  async create(
    userId: number,
    dto: CreateTransactionDto,
    file?: UploadedReceiptFile,
  ) {
    assertValidDate(dto.date);
    await this.assertCategoryAvailable(userId, dto.categoryId);

    const receipt = file ? validateReceiptFile(file) : null;
    const receiptUrl = receipt
      ? await this.storageService.uploadComprovante(receipt, userId)
      : null;

    try {
      const saved = await this.dataSource.transaction(async (manager) => {
        await this.applyBalanceDelta(
          manager,
          userId,
          dto.accountId,
          signedCents(TYPE_TO_DB[dto.type], dto.amount),
          INSUFFICIENT_BALANCE_MESSAGE,
        );

        const { id } = await manager.save(
          manager.create(Movimentacao, {
            idUsuario: userId,
            idContaFinanceira: dto.accountId,
            idCategoria: dto.categoryId,
            titulo: dto.title,
            descricao: dto.description?.trim() || null,
            valor: dto.amount.toFixed(2),
            tipo: TYPE_TO_DB[dto.type],
            dataTransacao: dto.date,
            comprovanteUrl: receiptUrl,
          }),
        );

        // Nova despesa: atualiza o valor gasto das metas dessa categoria.
        if (TYPE_TO_DB[dto.type] === EXPENSE_DB_TYPE) {
          await this.goalsService.recalculateByCategories(manager, userId, [
            dto.categoryId,
          ]);
        }

        return manager.findOneOrFail(Movimentacao, { where: { id } });
      });

      return this.toResponse(saved);
    } catch (error) {
      if (receiptUrl) {
        await this.storageService.removeComprovanteByUrl(receiptUrl);
      }
      throw error;
    }
  }

  async update(
    userId: number,
    id: number,
    dto: UpdateTransactionDto,
    file?: UploadedReceiptFile,
  ) {
    assertValidDate(dto.date);

    if (dto.categoryId !== undefined) {
      await this.assertCategoryAvailable(userId, dto.categoryId);
    }

    const receipt = file ? validateReceiptFile(file) : null;

    const current = await this.transactionsRepository.findOne({
      where: { id, idUsuario: userId },
    });

    if (!current) {
      throw new NotFoundException('Movimentação não encontrada.');
    }

    const previousUrl = current.comprovanteUrl;
    const uploadedUrl = receipt
      ? await this.storageService.uploadComprovante(receipt, userId)
      : null;

    try {
      const saved = await this.dataSource.transaction(async (manager) => {
        const existing = await manager.findOne(Movimentacao, {
          where: { id, idUsuario: userId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!existing) {
          throw new NotFoundException('Movimentação não encontrada.');
        }

        const previousEffect = signedCents(existing.tipo, existing.valor);
        // Categoria e tipo antes da edição: se a despesa mudou de categoria ou
        // deixou de ser despesa, as metas antigas também precisam ser refeitas.
        const previousCategoryId = existing.idCategoria;
        const previousType = existing.tipo;

        if (dto.title !== undefined) {
          existing.titulo = dto.title;
        }

        if (dto.description !== undefined) {
          existing.descricao = dto.description.trim() || null;
        }

        if (dto.amount !== undefined) {
          existing.valor = dto.amount.toFixed(2);
        }

        if (dto.type !== undefined) {
          existing.tipo = TYPE_TO_DB[dto.type];
        }

        if (dto.categoryId !== undefined) {
          existing.idCategoria = dto.categoryId;
        }

        if (dto.date) {
          existing.dataTransacao = dto.date;
        }

        if (uploadedUrl) {
          existing.comprovanteUrl = uploadedUrl;
        } else if (dto.removeReceipt) {
          existing.comprovanteUrl = null;
        }

        const balanceDelta =
          signedCents(existing.tipo, existing.valor) - previousEffect;

        if (balanceDelta !== 0) {
          await this.applyBalanceDelta(
            manager,
            userId,
            existing.idContaFinanceira,
            balanceDelta,
            'Saldo insuficiente na conta para salvar esta alteração.',
          );
        }

        await manager.save(existing);

        const affectedCategoryIds: number[] = [];

        if (previousType === EXPENSE_DB_TYPE) {
          affectedCategoryIds.push(previousCategoryId);
        }

        if (existing.tipo === EXPENSE_DB_TYPE) {
          affectedCategoryIds.push(existing.idCategoria);
        }

        await this.goalsService.recalculateByCategories(
          manager,
          userId,
          affectedCategoryIds,
        );

        return manager.findOneOrFail(Movimentacao, { where: { id } });
      });

      if (uploadedUrl && previousUrl) {
        await this.storageService.removeComprovanteByUrl(previousUrl);
      } else if (dto.removeReceipt && previousUrl) {
        await this.storageService.removeComprovanteByUrl(previousUrl);
      }

      return this.toResponse(saved);
    } catch (error) {
      if (uploadedUrl) {
        await this.storageService.removeComprovanteByUrl(uploadedUrl);
      }
      throw error;
    }
  }

  async remove(userId: number, id: number) {
    let receiptUrlToRemove: string | null = null;

    await this.dataSource.transaction(async (manager) => {
      const existing = await manager.findOne(Movimentacao, {
        where: { id, idUsuario: userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!existing) {
        throw new NotFoundException('Movimentação não encontrada.');
      }

      receiptUrlToRemove = existing.comprovanteUrl;

      // Excluir uma receita estorna o valor: se ele já foi gasto, o saldo
      // ficaria negativo e a exclusão é bloqueada.
      await this.applyBalanceDelta(
        manager,
        userId,
        existing.idContaFinanceira,
        -signedCents(existing.tipo, existing.valor),
        'Não é possível excluir esta movimentação porque o saldo da conta ficaria negativo.',
      );

      const removedCategoryId = existing.idCategoria;
      const wasExpense = existing.tipo === EXPENSE_DB_TYPE;

      // O comprovante fica na própria linha, então sai junto com a movimentação.
      await manager.remove(existing);

      // Despesa excluída: o valor gasto das metas da categoria diminui.
      if (wasExpense) {
        await this.goalsService.recalculateByCategories(manager, userId, [
          removedCategoryId,
        ]);
      }
    });

    if (receiptUrlToRemove) {
      await this.storageService.removeComprovanteByUrl(receiptUrlToRemove);
    }

    return { message: 'Movimentação removida com sucesso.' };
  }

  private async findAccountOrFail(userId: number, accountId: number) {
    const account = await this.accountsRepository.findOne({
      where: { id: accountId, usuario: { id: userId } },
    });

    if (!account) {
      throw new NotFoundException('Conta não encontrada.');
    }

    return account;
  }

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

  /**
   * O saldo é calculado no servidor: cada alteração atualiza `saldo_atual` de
   * forma atômica, na mesma transação da movimentação.
   *
   * Regra de negócio: o saldo nunca pode ficar negativo. Quando a alteração é
   * um débito, a própria condição do `UPDATE` (`saldo_atual + delta >= 0`)
   * impede a operação, o que também evita corrida entre requisições
   * simultâneas. Ao lançar a exceção, a transação inteira é desfeita.
   */
  private async applyBalanceDelta(
    manager: EntityManager,
    userId: number,
    accountId: number,
    deltaInCents: number,
    insufficientBalanceMessage = INSUFFICIENT_BALANCE_MESSAGE,
  ) {
    const query = manager
      .createQueryBuilder()
      .update(ContaFinanceira)
      .set({ saldoAtual: () => 'saldo_atual + :delta' })
      .where('id = :accountId AND id_usuario = :userId', { accountId, userId })
      .setParameter('delta', (deltaInCents / 100).toFixed(2));

    if (deltaInCents < 0) {
      query.andWhere('saldo_atual + :delta >= 0');
    }

    const result = await query.execute();

    if (result.affected) {
      return;
    }

    const accountExists = await manager.count(ContaFinanceira, {
      where: { id: accountId, usuario: { id: userId } },
    });

    if (!accountExists) {
      throw new NotFoundException('Conta não encontrada.');
    }

    throw new BadRequestException(insufficientBalanceMessage);
  }

  private async toResponse(transaction: Movimentacao) {
    const title = transaction.titulo?.trim();

    return {
      id: String(transaction.id),
      accountId: String(transaction.idContaFinanceira),
      title: title || transaction.descricao,
      description: title ? transaction.descricao : '',
      amount: Number(transaction.valor),
      type: transaction.tipo === TYPE_TO_DB.income ? 'income' : 'expense',
      categoryId: String(transaction.idCategoria),
      date: transaction.dataTransacao,
      receipt: await this.buildReceipt(transaction),
    };
  }

  private async buildReceipt(transaction: Movimentacao) {
    const receiptPath = transaction.comprovanteUrl;

    if (!receiptPath) {
      return null;
    }

    const signedUrl = await this.storageService.createSignedUrl(receiptPath, 120);

    return { url: signedUrl };
  }
}