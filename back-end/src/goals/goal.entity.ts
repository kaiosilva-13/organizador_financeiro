import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Categoria } from '../categories/category.entity';
import { Usuario } from '../users/user.entity';

@Entity('meta_financeira')
export class MetaFinanceira {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'id_usuario', type: 'int' })
  idUsuario: number;

  /**
   * As relações abaixo existem para o TypeORM manter as chaves estrangeiras
   * (`fk_meta_usuario` e `fk_meta_categoria`, com ON DELETE CASCADE) quando
   * `synchronize` estiver ativo. Sem elas, o `synchronize` removeria as FKs
   * criadas pelo script SQL. O código usa apenas as colunas `id_*`.
   */
  @ManyToOne(() => Usuario, {
    onDelete: 'CASCADE',
    nullable: false,
    createForeignKeyConstraints: true,
  })
  @JoinColumn({ name: 'id_usuario', foreignKeyConstraintName: 'fk_meta_usuario' })
  usuario?: Usuario;

  @Column({ name: 'id_categoria', type: 'int' })
  idCategoria: number;

  @ManyToOne(() => Categoria, {
    onDelete: 'CASCADE',
    nullable: false,
    createForeignKeyConstraints: true,
  })
  @JoinColumn({
    name: 'id_categoria',
    foreignKeyConstraintName: 'fk_meta_categoria',
  })
  categoria?: Categoria;

  @Column({ type: 'varchar', length: 150 })
  titulo: string;

  /** Valor máximo que o usuário se propõe a gastar (o "limite" da meta). */
  @Column({ type: 'numeric', precision: 10, scale: 2 })
  valor: string;

  /**
   * Soma das despesas da categoria dentro do período da meta.
   *
   * É mantido apenas por `GoalsService.recalculate*`: `update: false` impede
   * que um `save()` da meta sobrescreva o valor com um dado desatualizado, e
   * no cadastro o banco aplica o `DEFAULT 0.00`.
   */
  @Column({
    name: 'valor_gasto',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
    update: false,
  })
  valorGasto: string;

  @Column({ name: 'data_inicio', type: 'date' })
  dataInicio: string;

  @Column({ name: 'data_fim', type: 'date' })
  dataFim: string;

  /** Coluna gerada pelo banco: `true` enquanto `valor_gasto <= valor`. */
  @Column({
    type: 'boolean',
    generatedType: 'STORED',
    asExpression: 'valor_gasto <= valor',
    insert: false,
    update: false,
  })
  status: boolean;
}
