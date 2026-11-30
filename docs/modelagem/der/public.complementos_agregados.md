# public.complementos_agregados

## Columns

| Name               | Type                     | Default           | Nullable | Children                                                          | Parents                                                                                             | Comment |
| ------------------ | ------------------------ | ----------------- | -------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------- |
| id                 | uuid                     | gen_random_uuid() | false    | [public.complementos_agregados](public.complementos_agregados.md) |                                                                                                     |         |
| conta_id           | uuid                     |                   | false    | [public.complementos_agregados](public.complementos_agregados.md) | [public.contas](public.contas.md) [public.complementos_agregados](public.complementos_agregados.md) |         |
| autor_id           | uuid                     |                   | false    |                                                                   | [public.usuarios](public.usuarios.md)                                                               |         |
| periodo_inicio     | date                     |                   | false    |                                                                   |                                                                                                     |         |
| periodo_fim        | date                     |                   | false    |                                                                   |                                                                                                     |         |
| valor_adicional    | numeric(12,2)            |                   | false    |                                                                   |                                                                                                     |         |
| registrado_em      | timestamp with time zone | now()             | false    |                                                                   |                                                                                                     |         |
| substituido_por_id | uuid                     |                   | true     |                                                                   | [public.complementos_agregados](public.complementos_agregados.md)                                   |         |
| versao             | bigint                   | 0                 | false    |                                                                   |                                                                                                     |         |

## Constraints

| Name                                      | Type        | Definition                                                                                                    |
| ----------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| ck_complementos_agregados_periodo         | CHECK       | CHECK ((periodo_fim >= periodo_inicio))                                                                       |
| ck_complementos_agregados_substituicao    | CHECK       | CHECK (((substituido_por_id IS NULL) OR (substituido_por_id <> id)))                                          |
| ck_complementos_agregados_valor_adicional | CHECK       | CHECK ((valor_adicional > (0)::numeric))                                                                      |
| fk_complementos_agregados_conta           | FOREIGN KEY | FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT                                               |
| fk_complementos_agregados_autor           | FOREIGN KEY | FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT                                             |
| complementos_agregados_pkey               | PRIMARY KEY | PRIMARY KEY (id)                                                                                              |
| fk_complementos_agregados_substituido_por | FOREIGN KEY | FOREIGN KEY (conta_id, substituido_por_id) REFERENCES complementos_agregados(conta_id, id) ON DELETE RESTRICT |
| uq_complementos_agregados_conta_id        | UNIQUE      | UNIQUE (conta_id, id)                                                                                         |

## Indexes

| Name                                     | Definition                                                                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| complementos_agregados_pkey              | CREATE UNIQUE INDEX complementos_agregados_pkey ON public.complementos_agregados USING btree (id)                                          |
| uq_complementos_agregados_conta_id       | CREATE UNIQUE INDEX uq_complementos_agregados_conta_id ON public.complementos_agregados USING btree (conta_id, id)                         |
| idx_complementos_agregados_conta_periodo | CREATE INDEX idx_complementos_agregados_conta_periodo ON public.complementos_agregados USING btree (conta_id, periodo_inicio, periodo_fim) |

## Relations

```mermaid
erDiagram

"public.complementos_agregados" }o--o| "public.complementos_agregados" : "FOREIGN KEY (conta_id, substituido_por_id) REFERENCES complementos_agregados(conta_id, id) ON DELETE RESTRICT"
"public.complementos_agregados" }o--|| "public.contas" : "FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE RESTRICT"
"public.complementos_agregados" }o--|| "public.usuarios" : "FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE RESTRICT"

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
