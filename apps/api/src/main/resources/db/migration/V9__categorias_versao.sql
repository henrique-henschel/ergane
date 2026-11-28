-- Completa a Categoria do diagrama de classes (versao) e habilita FKs compostas por conta

ALTER TABLE categorias
    ADD COLUMN versao BIGINT NOT NULL DEFAULT 0;

ALTER TABLE categorias
    ADD CONSTRAINT uq_categorias_conta_id UNIQUE (conta_id, id);
