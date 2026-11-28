-- MetaVendas (UC29): valor desejado de vendas válidas para um período
-- D10 pendente: efeito de correções na meta e renovação do aviso

CREATE TABLE metas_vendas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    inicio DATE NOT NULL,
    fim DATE NOT NULL,
    valor_alvo NUMERIC(12, 2) NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_metas_vendas_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT ck_metas_vendas_periodo CHECK (fim >= inicio),
    CONSTRAINT ck_metas_vendas_valor_alvo CHECK (valor_alvo > 0)
);

CREATE INDEX idx_metas_vendas_conta_periodo ON metas_vendas (conta_id, inicio, fim);
