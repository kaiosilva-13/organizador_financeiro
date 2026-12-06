import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGoalsAndPurchasesTables1796590969325 implements MigrationInterface {
    name = 'AddGoalsAndPurchasesTables1796590969325'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`INSERT INTO "typeorm_metadata"("database", "schema", "table", "type", "name", "value") VALUES ($1, $2, $3, $4, $5, $6)`, ["brasil","public","controle_compras","GENERATED_COLUMN","valor_restante","valor_total - valor_pago_acumulado"]);
        await queryRunner.query(`CREATE TABLE "controle_compras" ("id" SERIAL NOT NULL, "id_usuario" integer NOT NULL, "nome_compra" character varying(150) NOT NULL, "descricao_compra" character varying(255), "valor_total" numeric(10,2) NOT NULL, "valor_pago_acumulado" numeric(10,2) NOT NULL DEFAULT '0', "valor_restante" numeric(10,2) GENERATED ALWAYS AS (valor_total - valor_pago_acumulado) STORED NOT NULL, "data_inicio" date NOT NULL, "data_fim_prevista" date NOT NULL, CONSTRAINT "PK_38141112895b305d1f50aca410f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`INSERT INTO "typeorm_metadata"("database", "schema", "table", "type", "name", "value") VALUES ($1, $2, $3, $4, $5, $6)`, ["brasil","public","meta_financeira","GENERATED_COLUMN","status","valor_gasto <= valor"]);
        await queryRunner.query(`CREATE TABLE "meta_financeira" ("id" SERIAL NOT NULL, "id_usuario" integer NOT NULL, "id_categoria" integer NOT NULL, "titulo" character varying(150) NOT NULL, "valor" numeric(10,2) NOT NULL, "valor_gasto" numeric(10,2) NOT NULL DEFAULT '0', "data_inicio" date NOT NULL, "data_fim" date NOT NULL, "status" boolean GENERATED ALWAYS AS (valor_gasto <= valor) STORED NOT NULL, CONSTRAINT "PK_9af23358a448d0fff8c8760fc67" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "meta_financeira" ADD CONSTRAINT "fk_meta_usuario" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "meta_financeira" ADD CONSTRAINT "fk_meta_categoria" FOREIGN KEY ("id_categoria") REFERENCES "categoria"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "meta_financeira" DROP CONSTRAINT "fk_meta_categoria"`);
        await queryRunner.query(`ALTER TABLE "meta_financeira" DROP CONSTRAINT "fk_meta_usuario"`);
        await queryRunner.query(`DROP TABLE "meta_financeira"`);
        await queryRunner.query(`DELETE FROM "typeorm_metadata" WHERE "type" = $1 AND "name" = $2 AND "database" = $3 AND "schema" = $4 AND "table" = $5`, ["GENERATED_COLUMN","status","brasil","public","meta_financeira"]);
        await queryRunner.query(`DROP TABLE "controle_compras"`);
        await queryRunner.query(`DELETE FROM "typeorm_metadata" WHERE "type" = $1 AND "name" = $2 AND "database" = $3 AND "schema" = $4 AND "table" = $5`, ["GENERATED_COLUMN","valor_restante","brasil","public","controle_compras"]);
    }

}
