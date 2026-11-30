# public.obrigacoes_financeiras

## Columns

| Name                 | Type          | Default           | Nullable | Children                                                                                                                            | Parents                                                                                                       | Comment |
| -------------------- | ------------- | ----------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------- |
| id                   | uuid          | gen_random_uuid() | false    | [public.recebimentos_informados](public.recebimentos_informados.md) [public.devolucoes_informadas](public.devolucoes_informadas.md) |                                                                                                               |         |
| conta_id             | uuid          |                   | false    | [public.recebimentos_informados](public.recebimentos_informados.md) [public.devolucoes_informadas](public.devolucoes_informadas.md) | [public.contas](public.contas.md) [public.vendas](public.vendas.md) [public.encomendas](public.encomendas.md) |         |
| encomenda_id         | uuid          |                   | true     |                                                                                                                                     | [public.encomendas](public.encomendas.md)                                                                     |         |
| venda_id             | uuid          |                   | true     |                                                                                                                                     | [public.vendas](public.vendas.md)                                                                             |         |
| valor_devido_vigente | numeric(12,2) |                   | false    |                                                                                                                                     |                                                                                                               |         |
| versao               | bigint        | 0                 | false    |                                                                                                                                     |                                                                                                               |         |

## Constraints

| Name                                           | Type        | Definition                                                                                  |
| ---------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| ck_obrigacoes_financeiras_origem               | CHECK       | CHECK (((encomenda_id IS NOT NULL) OR (venda_id IS NOT NULL)))                              |
| ck_obrigacoes_financeiras_valor_devido_vigente | CHECK       | CHECK ((valor_devido_vigente >= (0)::numeric))                                              |
| fk_obrigacoes_financeiras_conta                | FOREIGN KEY | FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT                             |
| fk_obrigacoes_financeiras_venda                | FOREIGN KEY | FOREIGN KEY (conta_id, venda_id) REFERENCES vendas(conta_id, id) ON DELETE RESTRICT         |
| fk_obrigacoes_financeiras_encomenda            | FOREIGN KEY | FOREIGN KEY (conta_id, encomenda_id) REFERENCES encomendas(conta_id, id) ON DELETE RESTRICT |
| obrigacoes_financeiras_pkey                    | PRIMARY KEY | PRIMARY KEY (id)                                                                            |
| uq_obrigacoes_financeiras_conta_id             | UNIQUE      | UNIQUE (conta_id, id)                                                                       |
| uq_obrigacoes_financeiras_encomenda            | UNIQUE      | UNIQUE (encomenda_id)                                                                       |
| uq_obrigacoes_financeiras_venda                | UNIQUE      | UNIQUE (venda_id)                                                                           |

## Indexes

| Name                                | Definition                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| obrigacoes_financeiras_pkey         | CREATE UNIQUE INDEX obrigacoes_financeiras_pkey ON public.obrigacoes_financeiras USING btree (id)                   |
| uq_obrigacoes_financeiras_conta_id  | CREATE UNIQUE INDEX uq_obrigacoes_financeiras_conta_id ON public.obrigacoes_financeiras USING btree (conta_id, id)  |
| uq_obrigacoes_financeiras_encomenda | CREATE UNIQUE INDEX uq_obrigacoes_financeiras_encomenda ON public.obrigacoes_financeiras USING btree (encomenda_id) |
| uq_obrigacoes_financeiras_venda     | CREATE UNIQUE INDEX uq_obrigacoes_financeiras_venda ON public.obrigacoes_financeiras USING btree (venda_id)         |

## Relations

```mermaid
erDiagram

"public.recebimentos_informados" }o--|| "public.obrigacoes_financeiras" : "FOREIGN KEY (conta_id, obrigacao_id) REFERENCES obrigacoes_financeiras(conta_id, id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--|| "public.obrigacoes_financeiras" : "FOREIGN KEY (conta_id, obrigacao_id) REFERENCES obrigacoes_financeiras(conta_id, id) ON DELETE RESTRICT"
"public.obrigacoes_financeiras" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.obrigacoes_financeiras" }o--o| "public.vendas" : "FOREIGN KEY (conta_id, venda_id) REFERENCES vendas(conta_id, id) ON DELETE RESTRICT"
"public.obrigacoes_financeiras" }o--o| "public.encomendas" : "FOREIGN KEY (conta_id, encomenda_id) REFERENCES encomendas(conta_id, id) ON DELETE RESTRICT"

"public.obrigacoes_financeiras" {
  uuid id
  uuid conta_id FK
  uuid encomenda_id FK
  uuid venda_id FK
  numeric_12_2_ valor_devido_vigente
  bigint versao
}
"public.recebimentos_informados" {
  uuid id
  uuid conta_id FK
  uuid obrigacao_id FK
  uuid autor_id FK
  numeric_12_2_ valor
  varchar_20_ forma_informada
  date ocorrencia_data
  time_without_time_zone ocorrencia_hora
  varchar_64_ ocorrencia_fuso
  timestamp_with_time_zone registrado_em
}
"public.devolucoes_informadas" {
  uuid id
  uuid conta_id FK
  uuid obrigacao_id FK
  uuid recebimento_origem_id FK
  uuid autor_id FK
  numeric_12_2_ valor
  varchar_500_ motivo
  date ocorrencia_data
  time_without_time_zone ocorrencia_hora
  varchar_64_ ocorrencia_fuso
  timestamp_with_time_zone registrada_em
}
"public.contas" {
  uuid id
  varchar_100_ nome
  timestamp_with_time_zone criada_em
  varchar_64_ fuso_horario
  boolean ativa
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
```

---

> Generated by [tbls](https://github.com/k1LoW/tbls)
