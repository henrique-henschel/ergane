# public.encomendas

## Columns

| Name              | Type                     | Default           | Nullable | Children                                                                                                                                                | Parents                                                             | Comment |
| ----------------- | ------------------------ | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------- |
| id                | uuid                     | gen_random_uuid() | false    | [public.vendas](public.vendas.md) [public.itens_encomenda](public.itens_encomenda.md) [public.obrigacoes_financeiras](public.obrigacoes_financeiras.md) |                                                                     |         |
| conta_id          | uuid                     |                   | false    | [public.vendas](public.vendas.md) [public.obrigacoes_financeiras](public.obrigacoes_financeiras.md)                                                     | [public.contas](public.contas.md) [public.vendas](public.vendas.md) |         |
| autor_id          | uuid                     |                   | false    |                                                                                                                                                         | [public.usuarios](public.usuarios.md)                               |         |
| referencia_pedido | varchar(100)             |                   | false    |                                                                                                                                                         |                                                                     |         |
| contato_opcional  | varchar(100)             |                   | true     |                                                                                                                                                         |                                                                     |         |
| descricao         | varchar(500)             |                   | true     |                                                                                                                                                         |                                                                     |         |
| total_combinado   | numeric(12,2)            |                   | false    |                                                                                                                                                         |                                                                     |         |
| entrega_prevista  | date                     |                   | false    |                                                                                                                                                         |                                                                     |         |
| situacao          | varchar(20)              |                   | false    |                                                                                                                                                         |                                                                     |         |
| venda_gerada_id   | uuid                     |                   | true     |                                                                                                                                                         | [public.vendas](public.vendas.md)                                   |         |
| versao            | bigint                   | 0                 | false    |                                                                                                                                                         |                                                                     |         |
| criada_em         | timestamp with time zone | now()             | false    |                                                                                                                                                         |                                                                     |         |

## Constraints

| Name                                       | Type        | Definition                                                                                                                                                                                                      |
| ------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ck_encomendas_contato_opcional_preenchido  | CHECK       | CHECK (((contato_opcional IS NULL) OR (btrim((contato_opcional)::text) <> ''::text)))                                                                                                                           |
| ck_encomendas_descricao_preenchida         | CHECK       | CHECK (((descricao IS NULL) OR (btrim((descricao)::text) <> ''::text)))                                                                                                                                         |
| ck_encomendas_referencia_pedido_preenchida | CHECK       | CHECK ((btrim((referencia_pedido)::text) <> ''::text))                                                                                                                                                          |
| ck_encomendas_situacao                     | CHECK       | CHECK (((situacao)::text = ANY ((ARRAY['ABERTA'::character varying, 'EM_PREPARACAO'::character varying, 'PRONTA'::character varying, 'ENTREGUE'::character varying, 'CANCELADA'::character varying])::text[]))) |
| ck_encomendas_total_combinado              | CHECK       | CHECK ((total_combinado >= (0)::numeric))                                                                                                                                                                       |
| fk_encomendas_conta                        | FOREIGN KEY | FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT                                                                                                                                                 |
| fk_encomendas_autor                        | FOREIGN KEY | FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT                                                                                                                                               |
| fk_encomendas_venda_gerada                 | FOREIGN KEY | FOREIGN KEY (conta_id, venda_gerada_id) REFERENCES vendas(conta_id, id) ON DELETE RESTRICT                                                                                                                      |
| encomendas_pkey                            | PRIMARY KEY | PRIMARY KEY (id)                                                                                                                                                                                                |
| uq_encomendas_conta_id                     | UNIQUE      | UNIQUE (conta_id, id)                                                                                                                                                                                           |
| uq_encomendas_venda_gerada                 | UNIQUE      | UNIQUE (venda_gerada_id)                                                                                                                                                                                        |

## Indexes

| Name                                  | Definition                                                                                                       |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| encomendas_pkey                       | CREATE UNIQUE INDEX encomendas_pkey ON public.encomendas USING btree (id)                                        |
| uq_encomendas_conta_id                | CREATE UNIQUE INDEX uq_encomendas_conta_id ON public.encomendas USING btree (conta_id, id)                       |
| uq_encomendas_venda_gerada            | CREATE UNIQUE INDEX uq_encomendas_venda_gerada ON public.encomendas USING btree (venda_gerada_id)                |
| idx_encomendas_conta_entrega_prevista | CREATE INDEX idx_encomendas_conta_entrega_prevista ON public.encomendas USING btree (conta_id, entrega_prevista) |

## Relations

```mermaid
erDiagram

"public.vendas" }o--o| "public.encomendas" : "FOREIGN KEY (conta_id, encomenda_origem_id) REFERENCES encomendas(conta_id, id) ON DELETE RESTRICT"
"public.itens_encomenda" }o--|| "public.encomendas" : "FOREIGN KEY (encomenda_id) REFERENCES encomendas(id) ON DELETE RESTRICT"
"public.obrigacoes_financeiras" }o--o| "public.encomendas" : "FOREIGN KEY (conta_id, encomenda_id) REFERENCES encomendas(conta_id, id) ON DELETE RESTRICT"
"public.encomendas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.encomendas" }o--o| "public.vendas" : "FOREIGN KEY (conta_id, venda_gerada_id) REFERENCES vendas(conta_id, id) ON DELETE RESTRICT"
"public.encomendas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"

"public.encomendas" {
  uuid id
  uuid conta_id FK
  uuid autor_id FK
  varchar_100_ referencia_pedido
  varchar_100_ contato_opcional
  varchar_500_ descricao
  numeric_12_2_ total_combinado
  date entrega_prevista
  varchar_20_ situacao
  uuid venda_gerada_id FK
  bigint versao
  timestamp_with_time_zone criada_em
}
"public.vendas" {
  uuid id
  uuid conta_id FK
  uuid autor_id FK
  date ocorrencia_data
  time_without_time_zone ocorrencia_hora
  varchar_64_ ocorrencia_fuso
  timestamp_with_time_zone registrada_em
  varchar_20_ situacao
  varchar_20_ origem
  numeric_12_2_ total_registrado
  varchar_20_ forma_pagamento_informada
  uuid encomenda_origem_id FK
  bigint versao
}
"public.itens_encomenda" {
  uuid id
  uuid encomenda_id FK
  uuid produto_id FK
  varchar_200_ descricao_snapshot
  numeric_12_3_ quantidade
  numeric_12_2_ preco_unitario
}
"public.obrigacoes_financeiras" {
  uuid id
  uuid conta_id FK
  uuid encomenda_id FK
  uuid venda_id FK
  numeric_12_2_ valor_devido_vigente
  bigint versao
}
"public.contas" {
  uuid id
  varchar_100_ nome
  timestamp_with_time_zone criada_em
  varchar_64_ fuso_horario
  boolean ativa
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
