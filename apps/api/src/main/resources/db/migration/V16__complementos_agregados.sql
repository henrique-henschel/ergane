-- ComplementoAgregado (UC24): valor adicional de vendas não detalhadas; não cria itens fictícios
-- D06 pendente: formas de complementação e detalhamento posterior de um resumo

CREATE TABLE complementos_agregados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    autor_id UUID NOT NULL,
    periodo_inicio DATE NOT NULL,
    periodo_fim DATE NOT NULL,
    valor_adicional NUMERIC(12, 2) NOT NULL,
    registrado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    substituido_por_id UUID,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_complementos_agregados_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_complementos_agregados_autor
        FOREIGN KEY (autor_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT uq_complementos_agregados_conta_id UNIQUE (conta_id, id),
    CONSTRAINT ck_complementos_agregados_periodo CHECK (periodo_fim >= periodo_inicio),
    CONSTRAINT ck_complementos_agregados_valor_adicional CHECK (valor_adicional > 0),
    CONSTRAINT ck_complementos_agregados_substituicao
        CHECK (substituido_por_id IS NULL OR substituido_por_id <> id)
);

ALTER TABLE complementos_agregados
    ADD CONSTRAINT fk_complementos_agregados_substituido_por
        FOREIGN KEY (conta_id, substituido_por_id)
        REFERENCES complementos_agregados (conta_id, id) ON DELETE RESTRICT;

CREATE INDEX idx_complementos_agregados_conta_periodo
    ON complementos_agregados (conta_id, periodo_inicio, periodo_fim);
