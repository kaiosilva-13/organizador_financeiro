/* criação tabela */
create table meta_financeira (
	id serial primary key,
	id_usuario INT not null,
	id_categoria int not null ,
	titulo varchar(150) not null,
	valor numeric(10,2) not null,
	valor_gasto numeric(10,2) not null default 0.00,
	data_inicio date not null ,
	data_fim date not null,
	status boolean generated always as (valor_gasto <= valor) stored,
	CONSTRAINT fk_meta_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id) ON DELETE CASCADE,
  CONSTRAINT fk_meta_categoria FOREIGN KEY (id_categoria) REFERENCES categoria(id) ON DELETE CASCADE
);

/* verificação padrão sempre que houver um cadastro, exclusão ou edição de movimentação,
   buscando metas compatíveis com usuário, categoria e data da movimentação */
select mf.id, mf.data_inicio, mf.data_fim
from meta_financeira mf
where mf.id_categoria = 1
  and mf.id_usuario = 1
  and '2026-12-06'::date between mf.data_inicio and mf.data_fim; /* valores de exemplo: id_categoria, id_usuario e data da movimentação */

/* para obter o valor gasto da meta específica, respeitando o período dela (data_inicio e data_fim) */
select coalesce(sum(m.valor), 0)::numeric(10,2) as valor_gasto
from movimentacao m
join meta_financeira mf
  on mf.id = 1 /* id da meta obtida na consulta anterior */
where m.id_categoria = mf.id_categoria
  and m.id_usuario = mf.id_usuario
  and m.tipo = 'DESPESA'
  and m.data_transacao between mf.data_inicio and mf.data_fim;

/* para calcular/atualizar o campo valor_gasto da meta específica */
update meta_financeira mf
set valor_gasto = 900 /* valor obtido na consulta anterior, 900 é apenas um exemplo */
where mf.id = 1; /* id da meta obtida */
