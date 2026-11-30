# public.devolucoes_informadas

## Columns

| Name                  | Type                     | Default           | Nullable | Children | Parents                                                                                                                                                                 | Comment |
| --------------------- | ------------------------ | ----------------- | -------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| id                    | uuid                     | gen_random_uuid() | false    |          |                                                                                                                                                                         |         |
| conta_id              | uuid                     |                   | false    |          | [public.contas](public.contas.md) [public.obrigacoes_financeiras](public.obrigacoes_financeiras.md) [public.recebimentos_informados](public.recebimentos_informados.md) |         |
| obrigacao_id          | uuid                     |                   | false    |          | [public.obrigacoes_financeiras](public.obrigacoes_financeiras.md)                                                                                                       |         |
| recebimento_origem_id | uuid                     |                   | true     |          | [public.recebimentos_informados](public.recebimentos_informados.md)                                                                                                     |         |
| autor_id              | uuid                     |                   | false    |          | [public.usuarios](public.usuarios.md)                                                                                                                                   |         |
| valor                 | numeric(12,2)            |                   | false    |          |                                                                                                                                                                         |         |
| motivo                | varchar(500)             |                   | false    |          |                                                                                                                                                                         |         |
| ocorrencia_data       | date                     |                   | false    |          |                                                                                                                                                                         |         |
| ocorrencia_hora       | time without time zone   |                   | true     |          |                                                                                                                                                                         |         |
| ocorrencia_fuso       | varchar(64)              |                   | true     |          |                                                                                                                                                                         |         |
| registrada_em         | timestamp with time zone | now()             | false    |          |                                                                                                                                                                         |         |

## Constraints

| Name                                                | Type        | Definition                                                                                                        |
| --------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| ck_devolucoes_informadas_motivo_preenchido          | CHECK       | CHECK ((btrim((motivo)::text) <> ''::text))                                                                       |
| ck_devolucoes_informadas_ocorrencia_fuso_preenchido | CHECK       | CHECK (((ocorrencia_fuso IS NULL) OR (btrim((ocorrencia_fuso)::text) <> ''::text)))                               |
| ck_devolucoes_informadas_valor                      | CHECK       | CHECK ((valor > (0)::numeric))                                                                                    |
| fk_devolucoes_informadas_conta                      | FOREIGN KEY | FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT                                                   |
| fk_devolucoes_informadas_autor                      | FOREIGN KEY | FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT                                                 |
| fk_devolucoes_informadas_obrigacao                  | FOREIGN KEY | FOREIGN KEY (conta_id, obrigacao_id) REFERENCES obrigacoes_financeiras(conta_id, id) ON DELETE RESTRICT           |
| fk_devolucoes_informadas_recebimento_origem         | FOREIGN KEY | FOREIGN KEY (conta_id, recebimento_origem_id) REFERENCES recebimentos_informados(conta_id, id) ON DELETE RESTRICT |
| devolucoes_informadas_pkey                          | PRIMARY KEY | PRIMARY KEY (id)                                                                                                  |

## Indexes

| Name                                       | Definition                                                                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| devolucoes_informadas_pkey                 | CREATE UNIQUE INDEX devolucoes_informadas_pkey ON public.devolucoes_informadas USING btree (id)                                 |
| idx_devolucoes_informadas_conta_obrigacao  | CREATE INDEX idx_devolucoes_informadas_conta_obrigacao ON public.devolucoes_informadas USING btree (conta_id, obrigacao_id)     |
| idx_devolucoes_informadas_conta_ocorrencia | CREATE INDEX idx_devolucoes_informadas_conta_ocorrencia ON public.devolucoes_informadas USING btree (conta_id, ocorrencia_data) |

## Relations

```mermaid
erDiagram

"public.devolucoes_informadas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--|| "public.obrigacoes_financeiras" : "FOREIGN KEY (conta_id, obrigacao_id) REFERENCES obrigacoes_financeiras(conta_id, id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--o| "public.recebimentos_informados" : "FOREIGN KEY (conta_id, recebimento_origem_id) REFERENCES recebimentos_informados(conta_id, id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"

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
