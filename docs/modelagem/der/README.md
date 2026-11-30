# ergane

## Tables

| Name                                                                      | Columns | Comment | Type       |
| ------------------------------------------------------------------------- | ------- | ------- | ---------- |
| [public.contas](public.contas.md)                                         | 5       |         | BASE TABLE |
| [public.categorias](public.categorias.md)                                 | 6       |         | BASE TABLE |
| [public.usuarios](public.usuarios.md)                                     | 9       |         | BASE TABLE |
| [public.acessos_negocio](public.acessos_negocio.md)                       | 7       |         | BASE TABLE |
| [public.sessoes](public.sessoes.md)                                       | 9       |         | BASE TABLE |
| [public.tentativas_login](public.tentativas_login.md)                     | 5       |         | BASE TABLE |
| [public.produtos](public.produtos.md)                                     | 13      |         | BASE TABLE |
| [public.acompanhamentos_quantidade](public.acompanhamentos_quantidade.md) | 9       |         | BASE TABLE |
| [public.vendas](public.vendas.md)                                         | 13      |         | BASE TABLE |
| [public.itens_venda](public.itens_venda.md)                               | 8       |         | BASE TABLE |
| [public.encomendas](public.encomendas.md)                                 | 12      |         | BASE TABLE |
| [public.itens_encomenda](public.itens_encomenda.md)                       | 6       |         | BASE TABLE |
| [public.complementos_agregados](public.complementos_agregados.md)         | 9       |         | BASE TABLE |
| [public.obrigacoes_financeiras](public.obrigacoes_financeiras.md)         | 6       |         | BASE TABLE |
| [public.recebimentos_informados](public.recebimentos_informados.md)       | 10      |         | BASE TABLE |
| [public.devolucoes_informadas](public.devolucoes_informadas.md)           | 11      |         | BASE TABLE |
| [public.operacoes_idempotentes](public.operacoes_idempotentes.md)         | 9       |         | BASE TABLE |
| [public.alteracoes_auditadas](public.alteracoes_auditadas.md)             | 11      |         | BASE TABLE |
| [public.metas_vendas](public.metas_vendas.md)                             | 6       |         | BASE TABLE |
| [public.preferencias_notificacao](public.preferencias_notificacao.md)     | 7       |         | BASE TABLE |
| [public.eventos_aviso](public.eventos_aviso.md)                           | 7       |         | BASE TABLE |

## Relations

```mermaid
erDiagram

"public.categorias" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.usuarios" }o--o| "public.contas" : "FOREIGN KEY (ultima_conta_id) REFERENCES contas(id) ON DELETE SET NULL"
"public.acessos_negocio" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.acessos_negocio" }o--|| "public.usuarios" : "FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.sessoes" }o--o| "public.contas" : "FOREIGN KEY (conta_ativa_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.sessoes" }o--|| "public.usuarios" : "FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.produtos" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.produtos" }o--|| "public.usuarios" : "FOREIGN KEY (criado_por_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.produtos" }o--o| "public.categorias" : "FOREIGN KEY (conta_id, categoria_id) REFERENCES categorias(conta_id, id) ON DELETE RESTRICT"
"public.acompanhamentos_quantidade" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.acompanhamentos_quantidade" }o--|| "public.produtos" : "FOREIGN KEY (conta_id, produto_id) REFERENCES produtos(conta_id, id) ON DELETE RESTRICT"
"public.vendas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.vendas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.vendas" }o--o| "public.encomendas" : "FOREIGN KEY (conta_id, encomenda_origem_id) REFERENCES encomendas(conta_id, id) ON DELETE RESTRICT"
"public.itens_venda" }o--|| "public.produtos" : "FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE RESTRICT"
"public.itens_venda" }o--|| "public.vendas" : "FOREIGN KEY (venda_id) REFERENCES vendas(id) ON DELETE RESTRICT"
"public.encomendas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.encomendas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.encomendas" }o--o| "public.vendas" : "FOREIGN KEY (conta_id, venda_gerada_id) REFERENCES vendas(conta_id, id) ON DELETE RESTRICT"
"public.itens_encomenda" }o--o| "public.produtos" : "FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE RESTRICT"
"public.itens_encomenda" }o--|| "public.encomendas" : "FOREIGN KEY (encomenda_id) REFERENCES encomendas(id) ON DELETE RESTRICT"
"public.complementos_agregados" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.complementos_agregados" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.complementos_agregados" }o--o| "public.complementos_agregados" : "FOREIGN KEY (conta_id, substituido_por_id) REFERENCES complementos_agregados(conta_id, id) ON DELETE RESTRICT"
"public.obrigacoes_financeiras" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.obrigacoes_financeiras" }o--o| "public.vendas" : "FOREIGN KEY (conta_id, venda_id) REFERENCES vendas(conta_id, id) ON DELETE RESTRICT"
"public.obrigacoes_financeiras" }o--o| "public.encomendas" : "FOREIGN KEY (conta_id, encomenda_id) REFERENCES encomendas(conta_id, id) ON DELETE RESTRICT"
"public.recebimentos_informados" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.recebimentos_informados" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.recebimentos_informados" }o--|| "public.obrigacoes_financeiras" : "FOREIGN KEY (conta_id, obrigacao_id) REFERENCES obrigacoes_financeiras(conta_id, id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--|| "public.obrigacoes_financeiras" : "FOREIGN KEY (conta_id, obrigacao_id) REFERENCES obrigacoes_financeiras(conta_id, id) ON DELETE RESTRICT"
"public.devolucoes_informadas" }o--o| "public.recebimentos_informados" : "FOREIGN KEY (conta_id, recebimento_origem_id) REFERENCES recebimentos_informados(conta_id, id) ON DELETE RESTRICT"
"public.operacoes_idempotentes" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.alteracoes_auditadas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.alteracoes_auditadas" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
"public.metas_vendas" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.preferencias_notificacao" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.preferencias_notificacao" }o--o| "public.usuarios" : "FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT"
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
"public.tentativas_login" {
  uuid id
  text email_normalizado
  integer falhas
  timestamp_with_time_zone janela_inicio_em
  timestamp_with_time_zone bloqueado_ate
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
"public.itens_encomenda" {
  uuid id
  uuid encomenda_id FK
  uuid produto_id FK
  varchar_200_ descricao_snapshot
  numeric_12_3_ quantidade
  numeric_12_2_ preco_unitario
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
