import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796515321951 implements MigrationInterface {
    name = 'InitialSchema1796515321951'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "movimentacao" ("id" SERIAL NOT NULL, "id_usuario" integer NOT NULL, "id_conta_financeira" integer NOT NULL, "id_categoria" integer NOT NULL, "titulo" character varying(255), "descricao" character varying(255), "valor" numeric(10,2) NOT NULL, "tipo" character varying(20) NOT NULL, "data_transacao" date NOT NULL, "comprovante_url" text, CONSTRAINT "PK_623863f0070f0cf47efcc0fb7c7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "usuario" ("id" SERIAL NOT NULL, "nome" character varying(100) NOT NULL, "email" character varying(100) NOT NULL, "senha_hash" character varying(255) NOT NULL, "criado_em" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_2863682842e688ca198eb25c124" UNIQUE ("email"), CONSTRAINT "PK_a56c58e5cabaa04fb2c98d2d7e2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "gasto_fixo" ("id" SERIAL NOT NULL, "id_usuario" integer NOT NULL, "titulo" character varying NOT NULL, "valor_estimado" numeric(10,2) NOT NULL, "dia_vencimento" integer NOT NULL, "status_ativo" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_879acf756f2866d4366052e1500" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "categoria" ("id" SERIAL NOT NULL, "id_usuario" integer, "nome" character varying(80) NOT NULL, "cor" character varying(20), CONSTRAINT "PK_f027836b77b84fb4c3a374dc70d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "conta_financeira" ("id" SERIAL NOT NULL, "nome_conta" character varying(100) NOT NULL, "tipo_conta" character varying(50) NOT NULL, "saldo_atual" numeric(10,2) NOT NULL DEFAULT '0', "id_usuario" integer NOT NULL, CONSTRAINT "PK_2d142db59b287cf423a84b2092d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "conta_financeira" ADD CONSTRAINT "FK_95a12bac262adfa2fc389b61bfd" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "conta_financeira" DROP CONSTRAINT "FK_95a12bac262adfa2fc389b61bfd"`);
        await queryRunner.query(`DROP TABLE "conta_financeira"`);
        await queryRunner.query(`DROP TABLE "categoria"`);
        await queryRunner.query(`DROP TABLE "gasto_fixo"`);
        await queryRunner.query(`DROP TABLE "usuario"`);
        await queryRunner.query(`DROP TABLE "movimentacao"`);
    }

}
