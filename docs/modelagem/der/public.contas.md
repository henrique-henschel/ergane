# public.contas

## Columns

| Name         | Type                     | Default                                | Nullable | Children                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Parents | Comment |
| ------------ | ------------------------ | -------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------- |
| id           | uuid                     | gen_random_uuid()                      | false    | [public.categorias](public.categorias.md) [public.usuarios](public.usuarios.md) [public.acessos_negocio](public.acessos_negocio.md) [public.sessoes](public.sessoes.md) [public.produtos](public.produtos.md) [public.acompanhamentos_quantidade](public.acompanhamentos_quantidade.md) [public.vendas](public.vendas.md) [public.encomendas](public.encomendas.md) [public.complementos_agregados](public.complementos_agregados.md) [public.obrigacoes_financeiras](public.obrigacoes_financeiras.md) [public.recebimentos_informados](public.recebimentos_informados.md) [public.devolucoes_informadas](public.devolucoes_informadas.md) [public.operacoes_idempotentes](public.operacoes_idempotentes.md) [public.alteracoes_auditadas](public.alteracoes_auditadas.md) [public.metas_vendas](public.metas_vendas.md) [public.preferencias_notificacao](public.preferencias_notificacao.md) [public.eventos_aviso](public.eventos_aviso.md) |         |         |
| nome         | varchar(100)             |                                        | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |         |         |
| criada_em    | timestamp with time zone | now()                                  | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |         |         |
| fuso_horario | varchar(64)              | 'America/Sao_Paulo'::character varying | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |         |         |
| ativa        | boolean                  | true                                   | false    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |         |         |

## Constraints

| Name                              | Type        | Definition                                        |
| --------------------------------- | ----------- | ------------------------------------------------- |
| ck_contas_fuso_horario_preenchido | CHECK       | CHECK ((btrim((fuso_horario)::text) <> ''::text)) |
| contas_nome_check                 | CHECK       | CHECK ((TRIM(BOTH FROM nome) <> ''::text))        |
| contas_pkey                       | PRIMARY KEY | PRIMARY KEY (id)                                  |

## Indexes

| Name        | Definition                                                        |
| ----------- | ----------------------------------------------------------------- |
| contas_pkey | CREATE UNIQUE INDEX contas_pkey ON public.contas USING btree (id) |

## Relations

```mermaid
erDiagram

"public.categorias" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.usuarios" }o--o| "public.contas" : "FOREIGN KEY (ultima_conta_id) REFERENCES contas(id) ON DELETE SET NULL"
"public.acessos_negocio" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.sessoes" }o--o| "public.contas" : "FOREIGN KEY (conta_ativa_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.produtos" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.acompanhamentos_quantidade" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.vendas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.encomendas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.complementos_agregados" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.obrigacoes_financeiras" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.recebimentos_informados" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.operacoes_idempotentes" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.alteracoes_auditadas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.metas_vendas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.preferencias_notificacao" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.eventos_aviso" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"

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
"public.metas_vendas" {
  uuid id
  uuid conta_id FK
  date inicio
  date fim
  numeric_12_2_ valor_alvo
  bigint versao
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
"public.eventos_aviso" {
  uuid id
  uuid conta_id FK
  varchar_30_ tipo
  varchar_200_ chave_deduplicacao
  uuid referencia_id
  timestamp_with_time_zone calculado_em
  jsonb dados_justificativa
}
```

---

> Generated by [tbls](https://github.com/k1LoW/tbls)
