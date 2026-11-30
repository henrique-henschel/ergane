# public.usuarios

## Columns

| Name                | Type                     | Default           | Nullable | Children                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Parents                           | Comment |
| ------------------- | ------------------------ | ----------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------- |
| id                  | uuid                     | gen_random_uuid() | false    | [public.acessos_negocio](public.acessos_negocio.md) [public.sessoes](public.sessoes.md) [public.produtos](public.produtos.md) [public.vendas](public.vendas.md) [public.encomendas](public.encomendas.md) [public.complementos_agregados](public.complementos_agregados.md) [public.recebimentos_informados](public.recebimentos_informados.md) [public.devolucoes_informadas](public.devolucoes_informadas.md) [public.alteracoes_auditadas](public.alteracoes_auditadas.md) [public.preferencias_notificacao](public.preferencias_notificacao.md) |                                   |         |
| nome                | text                     |                   | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                   |         |
| email               | text                     |                   | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                   |         |
| senha_hash          | text                     |                   | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                   |         |
| ativo               | boolean                  | true              | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                   |         |
| email_verificado_em | timestamp with time zone |                   | true     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                   |         |
| criado_em           | timestamp with time zone | now()             | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                   |         |
| atualizado_em       | timestamp with time zone | now()             | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                   |         |
| ultima_conta_id     | uuid                     |                   | true     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | [public.contas](public.contas.md) |         |

## Constraints

| Name                              | Type        | Definition                                                             |
| --------------------------------- | ----------- | ---------------------------------------------------------------------- |
| ck_usuarios_email_preenchido      | CHECK       | CHECK ((btrim(email) <> ''::text))                                     |
| ck_usuarios_nome_preenchido       | CHECK       | CHECK ((btrim(nome) <> ''::text))                                      |
| ck_usuarios_senha_hash_preenchida | CHECK       | CHECK ((btrim(senha_hash) <> ''::text))                                |
| fk_usuarios_ultima_conta          | FOREIGN KEY | FOREIGN KEY (ultima_conta_id) REFERENCES contas(id) ON DELETE SET NULL |
| usuarios_pkey                     | PRIMARY KEY | PRIMARY KEY (id)                                                       |

## Indexes

| Name              | Definition                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------ |
| usuarios_pkey     | CREATE UNIQUE INDEX usuarios_pkey ON public.usuarios USING btree (id)                      |
| uq_usuarios_email | CREATE UNIQUE INDEX uq_usuarios_email ON public.usuarios USING btree (lower(btrim(email))) |

## Relations

```mermaid
erDiagram

"public.acessos_negocio" }o--|| "public.usuarios" : "FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.sessoes" }o--|| "public.usuarios" : "FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.produtos" }o--|| "public.usuarios" : "FOREIGN KEY (criado_por_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.vendas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.encomendas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.complementos_agregados" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.recebimentos_informados" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.alteracoes_auditadas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.preferencias_notificacao" }o--o| "public.usuarios" : "FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.usuarios" }o--o| "public.contas" : "FOREIGN KEY (ultima_conta_id) REFERENCES contas(id) ON DELETE SET NULL"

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
"public.acessos_negocio" {
  uuid id
  uuid usuario_id FK
  uuid conta_id FK
  varchar_20_ papel
  boolean ativo
  timestamp_with_time_zone criado_em
  timestamp_with_time_zone atualizado_em
}
"public.sessoes" {
  uuid id
  uuid usuario_id FK
  uuid token_acesso_id
  varchar_64_ refresh_token_hash
  timestamp_with_time_zone criado_em
  timestamp_with_time_zone expira_em
  timestamp_with_time_zone limite_absoluto_em
  timestamp_with_time_zone revogada_em
  uuid conta_ativa_id FK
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
"public.complementos_agregados" {
  uuid id
  uuid conta_id FK
  uuid autor_id FK
  date periodo_inicio
  date periodo_fim
  numeric_12_2_ valor_adicional
  timestamp_with_time_zone registrado_em
  uuid substituido_por_id FK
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
"public.preferencias_notificacao" {
  uuid id
  uuid conta_id FK
  uuid usuario_id FK
  varchar_30_ tipo
  varchar_20_ canal
  boolean habilitada
  bigint versao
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
