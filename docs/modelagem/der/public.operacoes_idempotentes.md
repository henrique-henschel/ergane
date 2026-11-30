# public.operacoes_idempotentes

## Columns

| Name              | Type                     | Default           | Nullable | Children | Parents                           | Comment |
| ----------------- | ------------------------ | ----------------- | -------- | -------- | --------------------------------- | ------- |
| id                | uuid                     | gen_random_uuid() | false    |          |                                   |         |
| conta_id          | uuid                     |                   | false    |          | [public.contas](public.contas.md) |         |
| chave             | varchar(100)             |                   | false    |          |                                   |         |
| tipo              | varchar(40)              |                   | false    |          |                                   |         |
| hash_conteudo     | varchar(128)             |                   | false    |          |                                   |         |
| estado            | varchar(20)              |                   | false    |          |                                   |         |
| resultado_id      | uuid                     |                   | true     |          |                                   |         |
| resposta_canonica | jsonb                    |                   | true     |          |                                   |         |
| registrada_em     | timestamp with time zone | now()             | false    |          |                                   |         |

## Constraints

| Name                                               | Type        | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ck_operacoes_idempotentes_chave_preenchida         | CHECK       | CHECK ((btrim((chave)::text) <> ''::text))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ck_operacoes_idempotentes_estado                   | CHECK       | CHECK (((estado)::text = ANY ((ARRAY['EM_PROCESSAMENTO'::character varying, 'CONCLUIDA'::character varying, 'REJEITADA'::character varying])::text[])))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ck_operacoes_idempotentes_hash_conteudo_preenchido | CHECK       | CHECK ((btrim((hash_conteudo)::text) <> ''::text))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ck_operacoes_idempotentes_tipo                     | CHECK       | CHECK (((tipo)::text = ANY ((ARRAY['CADASTRAR_PRODUTO'::character varying, 'ARQUIVAR_PRODUTO'::character varying, 'REGISTRAR_VENDA'::character varying, 'CORRIGIR_VENDA'::character varying, 'CANCELAR_VENDA'::character varying, 'CADASTRAR_ENCOMENDA'::character varying, 'EDITAR_ENCOMENDA'::character varying, 'ALTERAR_SITUACAO_ENCOMENDA'::character varying, 'CONCLUIR_ENCOMENDA'::character varying, 'CANCELAR_ENCOMENDA'::character varying, 'INFORMAR_RECEBIMENTO'::character varying, 'INFORMAR_DEVOLUCAO'::character varying, 'COMPLEMENTAR_PERIODO'::character varying, 'RESOLVER_CONFLITO'::character varying])::text[]))) |
| fk_operacoes_idempotentes_conta                    | FOREIGN KEY | FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| operacoes_idempotentes_pkey                        | PRIMARY KEY | PRIMARY KEY (id)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| uq_operacoes_idempotentes_conta_chave              | UNIQUE      | UNIQUE (conta_id, chave)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Indexes

| Name                                  | Definition                                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| operacoes_idempotentes_pkey           | CREATE UNIQUE INDEX operacoes_idempotentes_pkey ON public.operacoes_idempotentes USING btree (id)                        |
| uq_operacoes_idempotentes_conta_chave | CREATE UNIQUE INDEX uq_operacoes_idempotentes_conta_chave ON public.operacoes_idempotentes USING btree (conta_id, chave) |

## Relations

```mermaid
erDiagram

"public.operacoes_idempotentes" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"

"public.operacoes_idempotentes" {
  uuid id
  uuid conta_id FK
  varchar_100_ chave
  varchar_40_ tipo
  varchar_128_ hash_conteudo
  varchar_20_ estado
  uuid resultado_id
  jsonb resposta_canonica
  timestamp_with_time_zone registrada_em
}
"public.contas" {
  uuid id
  varchar_100_ nome
  timestamp_with_time_zone criada_em
  varchar_64_ fuso_horario
  boolean ativa
}
```

---

> Generated by [tbls](https://github.com/k1LoW/tbls)
