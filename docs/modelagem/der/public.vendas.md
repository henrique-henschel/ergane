# public.vendas

## Columns

| Name                      | Type                     | Default           | Nullable | Children                                                                                                                                                | Parents                                                                     | Comment |
| ------------------------- | ------------------------ | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------- |
| id                        | uuid                     | gen_random_uuid() | false    | [public.itens_venda](public.itens_venda.md) [public.encomendas](public.encomendas.md) [public.obrigacoes_financeiras](public.obrigacoes_financeiras.md) |                                                                             |         |
| conta_id                  | uuid                     |                   | false    | [public.encomendas](public.encomendas.md) [public.obrigacoes_financeiras](public.obrigacoes_financeiras.md)                                             | [public.contas](public.contas.md) [public.encomendas](public.encomendas.md) |         |
| autor_id                  | uuid                     |                   | false    |                                                                                                                                                         | [public.usuarios](public.usuarios.md)                                       |         |
| ocorrencia_data           | date                     |                   | false    |                                                                                                                                                         |                                                                             |         |
| ocorrencia_hora           | time without time zone   |                   | true     |                                                                                                                                                         |                                                                             |         |
| ocorrencia_fuso           | varchar(64)              |                   | true     |                                                                                                                                                         |                                                                             |         |
| registrada_em             | timestamp with time zone | now()             | false    |                                                                                                                                                         |                                                                             |         |
| situacao                  | varchar(20)              |                   | false    |                                                                                                                                                         |                                                                             |         |
| origem                    | varchar(20)              |                   | false    |                                                                                                                                                         |                                                                             |         |
| total_registrado          | numeric(12,2)            |                   | false    |                                                                                                                                                         |                                                                             |         |
| forma_pagamento_informada | varchar(20)              |                   | true     |                                                                                                                                                         |                                                                             |         |
| encomenda_origem_id       | uuid                     |                   | true     |                                                                                                                                                         | [public.encomendas](public.encomendas.md)                                   |         |
| versao                    | bigint                   | 0                 | false    |                                                                                                                                                         |                                                                             |         |

## Constraints

| Name                                 | Type        | Definition                                                                                                                                                                                                                                                                 |
| ------------------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ck_vendas_forma_pagamento_informada  | CHECK       | CHECK (((forma_pagamento_informada IS NULL) OR ((forma_pagamento_informada)::text = ANY ((ARRAY['DINHEIRO'::character varying, 'PIX'::character varying, 'CARTAO_DEBITO'::character varying, 'CARTAO_CREDITO'::character varying, 'OUTRA'::character varying])::text[])))) |
| ck_vendas_ocorrencia_fuso_preenchido | CHECK       | CHECK (((ocorrencia_fuso IS NULL) OR (btrim((ocorrencia_fuso)::text) <> ''::text)))                                                                                                                                                                                        |
| ck_vendas_origem                     | CHECK       | CHECK (((origem)::text = ANY ((ARRAY['ATENDIMENTO'::character varying, 'OFFLINE'::character varying, 'ENCOMENDA'::character varying, 'COMPLEMENTO'::character varying])::text[])))                                                                                         |
| ck_vendas_situacao                   | CHECK       | CHECK (((situacao)::text = ANY ((ARRAY['VALIDA'::character varying, 'CANCELADA'::character varying])::text[])))                                                                                                                                                            |
| ck_vendas_total_registrado           | CHECK       | CHECK ((total_registrado >= (0)::numeric))                                                                                                                                                                                                                                 |
| fk_vendas_conta                      | FOREIGN KEY | FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT                                                                                                                                                                                                            |
| fk_vendas_autor                      | FOREIGN KEY | FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT                                                                                                                                                                                                          |
| vendas_pkey                          | PRIMARY KEY | PRIMARY KEY (id)                                                                                                                                                                                                                                                           |
| uq_vendas_conta_id                   | UNIQUE      | UNIQUE (conta_id, id)                                                                                                                                                                                                                                                      |
| uq_vendas_encomenda_origem           | UNIQUE      | UNIQUE (encomenda_origem_id)                                                                                                                                                                                                                                               |
| fk_vendas_encomenda_origem           | FOREIGN KEY | FOREIGN KEY (conta_id, encomenda_origem_id) REFERENCES encomendas(conta_id, id) ON DELETE RESTRICT                                                                                                                                                                         |

## Indexes

| Name                        | Definition                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| vendas_pkey                 | CREATE UNIQUE INDEX vendas_pkey ON public.vendas USING btree (id)                                 |
| uq_vendas_conta_id          | CREATE UNIQUE INDEX uq_vendas_conta_id ON public.vendas USING btree (conta_id, id)                |
| uq_vendas_encomenda_origem  | CREATE UNIQUE INDEX uq_vendas_encomenda_origem ON public.vendas USING btree (encomenda_origem_id) |
| idx_vendas_conta_ocorrencia | CREATE INDEX idx_vendas_conta_ocorrencia ON public.vendas USING btree (conta_id, ocorrencia_data) |

## Relations

```mermaid
erDiagram

"public.itens_venda" }o--|| "public.vendas" : "FOREIGN KEY (venda_id) REFERENCES vendas(id) ON DELETE RESTRICT"
"public.encomendas" }o--o| "public.vendas" : "FOREIGN KEY (conta_id, venda_gerada_id) REFERENCES vendas(conta_id, id) ON DELETE RESTRICT"
"public.obrigacoes_financeiras" }o--o| "public.vendas" : "FOREIGN KEY (conta_id, venda_id) REFERENCES vendas(conta_id, id) ON DELETE RESTRICT"
"public.vendas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.vendas" }o--o| "public.encomendas" : "FOREIGN KEY (conta_id, encomenda_origem_id) REFERENCES encomendas(conta_id, id) ON DELETE RESTRICT"
"public.vendas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"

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
