import dataSource from '../data-source';

interface DefaultCategory {
  nome: string;
  cor: string;
}

const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { nome: 'Alimentação', cor: '#ef4444' },
  { nome: 'Moradia', cor: '#3b82f6' },
  { nome: 'Transporte', cor: '#f59e0b' },
  { nome: 'Saúde', cor: '#10b981' },
  { nome: 'Lazer', cor: '#8b5cf6' },
  { nome: 'Salário', cor: '#22c55e' },
  { nome: 'Outros', cor: '#6b7280' },
];

async function runSeed(): Promise<void> {
  await dataSource.initialize();

  try {
    const queryRunner = dataSource.createQueryRunner();

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

    if (adminEmail && adminPasswordHash) {
      const existingAdmin = await queryRunner.query(
        'SELECT id FROM "usuario" WHERE "email" = $1 LIMIT 1',
        [adminEmail],
      );

      if (existingAdmin.length === 0) {
        await queryRunner.query(
          'INSERT INTO "usuario" ("nome", "email", "senha_hash") VALUES ($1, $2, $3)',
          ['Administrador', adminEmail, adminPasswordHash],
        );
      }
    }

    for (const category of DEFAULT_CATEGORIES) {
      const existingCategory = await queryRunner.query(
        'SELECT id FROM "categoria" WHERE "nome" = $1 AND "id_usuario" IS NULL LIMIT 1',
        [category.nome],
      );

      if (existingCategory.length === 0) {
        await queryRunner.query(
          'INSERT INTO "categoria" ("id_usuario", "nome", "cor") VALUES ($1, $2, $3)',
          [null, category.nome, category.cor],
        );
      }
    }
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});