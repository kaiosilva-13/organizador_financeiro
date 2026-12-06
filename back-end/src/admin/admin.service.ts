import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { DataSource } from 'typeorm';
import { isAdminEmail } from '../auth/admin.util';

const CACHE_TTL_MS = 30_000;
const METRICS_CACHE_KEY = 'admin:metrics';

type UsersPageResponse = {
  items: Array<{
    id: number;
    name: string;
    email: string;
    createdAt: Date | string | null;
  }>;
  total: number;
  page: number;
  totalPages: number;
};

type AdminMetricsResponse = {
  users: number;
  accounts: number;
  transactions: number;
  fixedExpenses: number;
};

@Injectable()
export class AdminService {
  private readonly userListCacheKeys = new Set<string>();

  constructor(
    private readonly dataSource: DataSource,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  private getUsersCacheKey(page: number, limit: number): string {
    return `admin:users:page:${page}:limit:${limit}`;
  }

  private async invalidateAdminReadCaches(): Promise<void> {
    const keysToDelete = [METRICS_CACHE_KEY, ...this.userListCacheKeys];
    this.userListCacheKeys.clear();

    await Promise.all(keysToDelete.map((key) => this.cacheManager.del(key)));
  }

  async listUsers(page: number, limit: number): Promise<UsersPageResponse> {
    const cacheKey = this.getUsersCacheKey(page, limit);
    const cached = await this.cacheManager.get<UsersPageResponse>(cacheKey);

    if (cached) {
      return cached;
    }

    const [{ total }] = await this.dataSource.query(
      'SELECT COUNT(u.id) AS total FROM usuario u',
    );

    const totalUsers = Number(total);
    const totalPages = Math.max(1, Math.ceil(totalUsers / limit));

    const rows: Array<{
      id: number;
      name: string;
      email: string;
      createdAt: Date | string | null;
    }> = await this.dataSource.query(
      `SELECT u.id,
              u.nome AS name,
              u.email,
              u.criado_em AS "createdAt"
         FROM usuario u
        ORDER BY u.criado_em DESC NULLS LAST, u.id DESC
        LIMIT $1 OFFSET $2`,
      [limit, (page - 1) * limit],
    );

    const response: UsersPageResponse = {
      items: rows,
      total: totalUsers,
      page,
      totalPages,
    };

    this.userListCacheKeys.add(cacheKey);
    await this.cacheManager.set(cacheKey, response, CACHE_TTL_MS);

    return response;
  }

  async getMetrics(): Promise<AdminMetricsResponse> {
    const cached = await this.cacheManager.get<AdminMetricsResponse>(
      METRICS_CACHE_KEY,
    );

    if (cached) {
      return cached;
    }

    const [users, transactions, accounts, fixedExpenses] = await Promise.all([
      this.dataSource.query('SELECT COUNT(u.id) AS total FROM usuario u'),
      this.dataSource.query('SELECT COUNT(m.id) AS total FROM movimentacao m'),
      this.dataSource.query(
        'SELECT COUNT(cf.id) AS total FROM conta_financeira cf',
      ),
      this.dataSource.query('SELECT COUNT(gf.id) AS total FROM gasto_fixo gf'),
    ]);

    const response: AdminMetricsResponse = {
      users: Number(users[0].total),
      accounts: Number(accounts[0].total),
      transactions: Number(transactions[0].total),
      fixedExpenses: Number(fixedExpenses[0].total),
    };

    await this.cacheManager.set(METRICS_CACHE_KEY, response, CACHE_TTL_MS);

    return response;
  }

  async deleteUser(userId: number) {
    const cacheKey = `admin:delete-user:${userId}`;
    const cachedResult = await this.cacheManager.get<{ message: string }>(
      cacheKey,
    );

    if (cachedResult) {
      return cachedResult;
    }

    await this.dataSource.transaction(async (manager) => {
      const found: Array<{ id: number; email: string }> = await manager.query(
        'SELECT id, email FROM usuario WHERE id = $1',
        [userId],
      );

      if (found.length === 0) {
        throw new NotFoundException('Usuário não encontrado.');
      }

      if (isAdminEmail(found[0].email)) {
        throw new BadRequestException(
          'A conta do administrador não pode ser excluída.',
        );
      }

      await manager.query('DELETE FROM movimentacao WHERE id_usuario = $1', [
        userId,
      ]);
      await manager.query('DELETE FROM gasto_fixo WHERE id_usuario = $1', [
        userId,
      ]);
      await manager.query(
        'DELETE FROM conta_financeira WHERE id_usuario = $1',
        [userId],
      );
      await manager.query('DELETE FROM categoria WHERE id_usuario = $1', [
        userId,
      ]);
      await manager.query('DELETE FROM usuario WHERE id = $1', [userId]);
    });

    await this.invalidateAdminReadCaches();

    const result = {
      message: 'Usuário e todos os dados vinculados foram excluídos.',
    };

    await this.cacheManager.set(cacheKey, result, CACHE_TTL_MS);

    return result;
  }
}