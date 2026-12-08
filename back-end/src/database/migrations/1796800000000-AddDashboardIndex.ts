import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDashboardIndex1796800000000 implements MigrationInterface {
    name = 'AddDashboardIndex1796800000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_movimentacao_dashboard" ON "movimentacao" ("id_usuario", "data_transacao") INCLUDE ("id_conta_financeira", "tipo", "valor", "id_categoria")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_movimentacao_dashboard"`);
    }

}