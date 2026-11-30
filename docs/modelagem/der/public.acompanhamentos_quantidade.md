# public.acompanhamentos_quantidade

## Columns

| Name                   | Type          | Default           | Nullable | Children | Parents                                                                 | Comment |
| ---------------------- | ------------- | ----------------- | -------- | -------- | ----------------------------------------------------------------------- | ------- |
| id                     | uuid          | gen_random_uuid() | false    |          |                                                                         |         |
| conta_id               | uuid          |                   | false    |          | [public.contas](public.contas.md) [public.produtos](public.produtos.md) |         |
| produto_id             | uuid          |                   | false    |          | [public.produtos](public.produtos.md)                                   |         |
| habilitado             | boolean       |                   | false    |          |                                                                         |         |
| saldo_referencia       | numeric(12,3) |                   | true     |          |                                                                         |         |
| data_referencia        | date          |                   | true     |          |                                                                         |         |
| politica_insuficiencia | varchar(20)   |                   | true     |          |                                                                         |         |
| limite_minimo          | numeric(12,3) |                   | true     |          |                                                                         |         |
| versao                 | bigint        | 0                 | false    |          |                                                                         |         |

## Constraints

| Name                                        | Type        | Definition                                                                                                                                                        |
| ------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ck_acompanhamentos_quantidade_limite_minimo | CHECK       | CHECK (((limite_minimo IS NULL) OR (limite_minimo >= (0)::numeric)))                                                                                              |
| ck_acompanhamentos_quantidade_politica      | CHECK       | CHECK (((politica_insuficiencia IS NULL) OR ((politica_insuficiencia)::text = ANY ((ARRAY['AVISO'::character varying, 'BLOQUEIO'::character varying])::text[])))) |
| ck_acompanhamentos_quantidade_referencia    | CHECK       | CHECK (((saldo_referencia IS NULL) OR (data_referencia IS NOT NULL)))                                                                                             |
| fk_acompanhamentos_quantidade_conta         | FOREIGN KEY | FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT                                                                                                   |
| fk_acompanhamentos_quantidade_produto       | FOREIGN KEY | FOREIGN KEY (conta_id, produto_id) REFERENCES produtos(conta_id, id) ON DELETE RESTRICT                                                                           |
| acompanhamentos_quantidade_pkey             | PRIMARY KEY | PRIMARY KEY (id)                                                                                                                                                  |
| uq_acompanhamentos_quantidade_produto       | UNIQUE      | UNIQUE (produto_id)                                                                                                                                               |

## Indexes

| Name                                  | Definition                                                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| acompanhamentos_quantidade_pkey       | CREATE UNIQUE INDEX acompanhamentos_quantidade_pkey ON public.acompanhamentos_quantidade USING btree (id)               |
| uq_acompanhamentos_quantidade_produto | CREATE UNIQUE INDEX uq_acompanhamentos_quantidade_produto ON public.acompanhamentos_quantidade USING btree (produto_id) |

## Relations

```mermaid
erDiagram

"public.acompanhamentos_quantidade" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.acompanhamentos_quantidade" }o--|| "public.produtos" : "FOREIGN KEY (conta_id, produto_id) REFERENCES produtos(conta_id, id) ON DELETE RESTRICT"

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
"public.contas" {
  uuid id
  varchar_100_ nome
  timestamp_with_time_zone criada_em
  varchar_64_ fuso_horario
  boolean ativa
}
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
```

---

> Generated by [tbls](https://github.com/k1LoW/tbls)
