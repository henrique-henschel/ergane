# public.produtos

## Columns

| Name           | Type                     | Default           | Nullable | Children                                                                                                                                                                  | Parents                                                                     | Comment |
| -------------- | ------------------------ | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------- |
| id             | uuid                     | gen_random_uuid() | false    | [public.acompanhamentos_quantidade](public.acompanhamentos_quantidade.md) [public.itens_venda](public.itens_venda.md) [public.itens_encomenda](public.itens_encomenda.md) |                                                                             |         |
| conta_id       | uuid                     |                   | false    | [public.acompanhamentos_quantidade](public.acompanhamentos_quantidade.md)                                                                                                 | [public.contas](public.contas.md) [public.categorias](public.categorias.md) |         |
| categoria_id   | uuid                     |                   | true     |                                                                                                                                                                           | [public.categorias](public.categorias.md)                                   |         |
| nome           | varchar(100)             |                   | false    |                                                                                                                                                                           |                                                                             |         |
| diferenciador  | varchar(100)             |                   | true     |                                                                                                                                                                           |                                                                             |         |
| descricao      | varchar(500)             |                   | true     |                                                                                                                                                                           |                                                                             |         |
| preco_venda    | numeric(12,2)            |                   | false    |                                                                                                                                                                           |                                                                             |         |
| custo_unitario | numeric(12,2)            |                   | true     |                                                                                                                                                                           |                                                                             |         |
| validade       | date                     |                   | true     |                                                                                                                                                                           |                                                                             |         |
| arquivado_em   | timestamp with time zone |                   | true     |                                                                                                                                                                           |                                                                             |         |
| versao         | bigint                   | 0                 | false    |                                                                                                                                                                           |                                                                             |         |
| criado_por_id  | uuid                     |                   | false    |                                                                                                                                                                           | [public.usuarios](public.usuarios.md)                                       |         |
| criado_em      | timestamp with time zone | now()             | false    |                                                                                                                                                                           |                                                                             |         |

## Constraints

| Name                                 | Type        | Definition                                                                                  |
| ------------------------------------ | ----------- | ------------------------------------------------------------------------------------------- |
| ck_produtos_custo_unitario           | CHECK       | CHECK (((custo_unitario IS NULL) OR (custo_unitario >= (0)::numeric)))                      |
| ck_produtos_descricao_preenchida     | CHECK       | CHECK (((descricao IS NULL) OR (btrim((descricao)::text) <> ''::text)))                     |
| ck_produtos_diferenciador_preenchido | CHECK       | CHECK (((diferenciador IS NULL) OR (btrim((diferenciador)::text) <> ''::text)))             |
| ck_produtos_nome_preenchido          | CHECK       | CHECK ((btrim((nome)::text) <> ''::text))                                                   |
| ck_produtos_preco_venda              | CHECK       | CHECK ((preco_venda >= (0)::numeric))                                                       |
| fk_produtos_conta                    | FOREIGN KEY | FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT                             |
| fk_produtos_criado_por               | FOREIGN KEY | FOREIGN KEY (criado_por_id) REFERENCES usuarios(id) ON DELETE RESTRICT                      |
| fk_produtos_categoria                | FOREIGN KEY | FOREIGN KEY (conta_id, categoria_id) REFERENCES categorias(conta_id, id) ON DELETE RESTRICT |
| produtos_pkey                        | PRIMARY KEY | PRIMARY KEY (id)                                                                            |
| uq_produtos_conta_id                 | UNIQUE      | UNIQUE (conta_id, id)                                                                       |

## Indexes

| Name                                 | Definition                                                                                                                                                                                                                        |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| produtos_pkey                        | CREATE UNIQUE INDEX produtos_pkey ON public.produtos USING btree (id)                                                                                                                                                             |
| uq_produtos_conta_id                 | CREATE UNIQUE INDEX uq_produtos_conta_id ON public.produtos USING btree (conta_id, id)                                                                                                                                            |
| uq_produtos_conta_nome_diferenciador | CREATE UNIQUE INDEX uq_produtos_conta_nome_diferenciador ON public.produtos USING btree (conta_id, lower(btrim((nome)::text)), lower(btrim((COALESCE(diferenciador, ''::character varying))::text))) WHERE (arquivado_em IS NULL) |
| idx_produtos_conta_categoria         | CREATE INDEX idx_produtos_conta_categoria ON public.produtos USING btree (conta_id, categoria_id)                                                                                                                                 |

## Relations

```mermaid
erDiagram

"public.acompanhamentos_quantidade" }o--|| "public.produtos" : "FOREIGN KEY (conta_id, produto_id) REFERENCES produtos(conta_id, id) ON DELETE RESTRICT"
"public.itens_venda" }o--|| "public.produtos" : "FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE RESTRICT"
"public.itens_encomenda" }o--o| "public.produtos" : "FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE RESTRICT"
"public.produtos" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.produtos" }o--o| "public.categorias" : "FOREIGN KEY (conta_id, categoria_id) REFERENCES categorias(conta_id, id) ON DELETE RESTRICT"
"public.produtos" }o--|| "public.usuarios" : "FOREIGN KEY (criado_por_id) REFERENCES usuarios(id) ON DELETE RESTRICT"

"public.produtos" {
  uuid id
  uuid conta_id FK
  uuid categoria_id FK
  varchar_100_ nome
  varchar_100_ diferenciador
  varchar_500_ descricao
  numeric_12_2_ preco_venda
  numeric_12_2_ custo_unitario
  date validade
  timestamp_with_time_zone arquivado_em
  bigint versao
  uuid criado_por_id FK
  timestamp_with_time_zone criado_em
}
"public.acompanhamentos_quantidade" {
  uuid id
  uuid conta_id FK
  uuid produto_id FK
  boolean habilitado
  numeric_12_3_ saldo_referencia
  date data_referencia
  varchar_20_ politica_insuficiencia
  numeric_12_3_ limite_minimo
  bigint versao
}
"public.itens_venda" {
  uuid id
  uuid venda_id FK
  uuid produto_id FK
  varchar_100_ nome_snapshot
  varchar_100_ diferenciador_snapshot
  numeric_12_3_ quantidade
  numeric_12_2_ preco_unitario_snapshot
  numeric_12_2_ custo_unitario_snapshot
}
"public.itens_encomenda" {
  uuid id
  uuid encomenda_id FK
  uuid produto_id FK
  varchar_200_ descricao_snapshot
  numeric_12_3_ quantidade
  numeric_12_2_ preco_unitario
}
"public.contas" {
  uuid id
  varchar_100_ nome
  timestamp_with_time_zone criada_em
  varchar_64_ fuso_horario
  boolean ativa
}
"public.categorias" {
  uuid id
  uuid conta_id FK
  varchar_100_ nome
  timestamp_with_time_zone criado_em
  timestamp_with_time_zone atualizado_em
  bigint versao
}
"public.usuarios" {
  uuid id
  text nome
  text email
  text senha_hash
  boolean ativo
  timestamp_with_time_zone email_verificado_em
  timestamp_with_time_zone criado_em
  timestamp_with_time_zone atualizado_em
  uuid ultima_conta_id FK
}
```

---

> Generated by [tbls](https://github.com/k1LoW/tbls)
