# public.alteracoes_auditadas

## Columns

| Name                | Type                     | Default           | Nullable | Children | Parents                               | Comment |
| ------------------- | ------------------------ | ----------------- | -------- | -------- | ------------------------------------- | ------- |
| id                  | uuid                     | gen_random_uuid() | false    |          |                                       |         |
| conta_id            | uuid                     |                   | false    |          | [public.contas](public.contas.md)     |         |
| entidade_tipo       | varchar(40)              |                   | false    |          |                                       |         |
| entidade_id         | uuid                     |                   | false    |          |                                       |         |
| versao_anterior     | bigint                   |                   | true     |          |                                       |         |
| versao_nova         | bigint                   |                   | false    |          |                                       |         |
| valores_anteriores  | jsonb                    |                   | true     |          |                                       |         |
| valores_posteriores | jsonb                    |                   | true     |          |                                       |         |
| autor_id            | uuid                     |                   | false    |          | [public.usuarios](public.usuarios.md) |         |
| ocorrida_em         | timestamp with time zone | now()             | false    |          |                                       |         |
| motivo              | varchar(500)             |                   | true     |          |                                       |         |

## Constraints

| Name                                      | Type        | Definition                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ck_alteracoes_auditadas_entidade_tipo     | CHECK       | CHECK (((entidade_tipo)::text = ANY ((ARRAY['PRODUTO'::character varying, 'CATEGORIA'::character varying, 'ACOMPANHAMENTO_QUANTIDADE'::character varying, 'VENDA'::character varying, 'ENCOMENDA'::character varying, 'COMPLEMENTO_AGREGADO'::character varying, 'OBRIGACAO_FINANCEIRA'::character varying, 'META_VENDAS'::character varying, 'PREFERENCIA_NOTIFICACAO'::character varying])::text[]))) |
| ck_alteracoes_auditadas_motivo_preenchido | CHECK       | CHECK (((motivo IS NULL) OR (btrim((motivo)::text) <> ''::text)))                                                                                                                                                                                                                                                                                                                                       |
| ck_alteracoes_auditadas_versoes           | CHECK       | CHECK (((versao_anterior IS NULL) OR (versao_nova > versao_anterior)))                                                                                                                                                                                                                                                                                                                                  |
| fk_alteracoes_auditadas_conta             | FOREIGN KEY | FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT                                                                                                                                                                                                                                                                                                                                         |
| fk_alteracoes_auditadas_autor             | FOREIGN KEY | FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT                                                                                                                                                                                                                                                                                                                                       |
| alteracoes_auditadas_pkey                 | PRIMARY KEY | PRIMARY KEY (id)                                                                                                                                                                                                                                                                                                                                                                                        |

## Indexes

| Name                                    | Definition                                                                                                                             |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| alteracoes_auditadas_pkey               | CREATE UNIQUE INDEX alteracoes_auditadas_pkey ON public.alteracoes_auditadas USING btree (id)                                          |
| idx_alteracoes_auditadas_conta_entidade | CREATE INDEX idx_alteracoes_auditadas_conta_entidade ON public.alteracoes_auditadas USING btree (conta_id, entidade_tipo, entidade_id) |

## Relations

```mermaid
erDiagram

"public.alteracoes_auditadas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.alteracoes_auditadas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"

"public.alteracoes_auditadas" {
  uuid id
  uuid conta_id FK
  varchar_40_ entidade_tipo
  uuid entidade_id
  bigint versao_anterior
  bigint versao_nova
  jsonb valores_anteriores
  jsonb valores_posteriores
  uuid autor_id FK
  timestamp_with_time_zone ocorrida_em
  varchar_500_ motivo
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
