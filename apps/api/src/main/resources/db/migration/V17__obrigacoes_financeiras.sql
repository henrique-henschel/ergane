-- ObrigacaoFinanceira (UC18, UC20): encomenda convertida e venda vinculada são a mesma obrigação (RT05)
-- D05 pendente: excesso recebido, ajuste do total e cálculo do saldo

CREATE TABLE obrigacoes_financeiras (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    encomenda_id UUID,
    venda_id UUID,
    valor_devido_vigente NUMERIC(12, 2) NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_obrigacoes_financeiras_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_obrigacoes_financeiras_encomenda
        FOREIGN KEY (conta_id, encomenda_id)
        REFERENCES encomendas (conta_id, id) ON DELETE RESTRICT,
    CONSTRAINT fk_obrigacoes_financeiras_venda
        FOREIGN KEY (conta_id, venda_id)
        REFERENCES vendas (conta_id, id) ON DELETE RESTRICT,
    CONSTRAINT uq_obrigacoes_financeiras_conta_id UNIQUE (conta_id, id),
    CONSTRAINT uq_obrigacoes_financeiras_encomenda UNIQUE (encomenda_id),
    CONSTRAINT uq_obrigacoes_financeiras_venda UNIQUE (venda_id),
    CONSTRAINT ck_obrigacoes_financeiras_origem
        CHECK (encomenda_id IS NOT NULL OR venda_id IS NOT NULL),
    CONSTRAINT ck_obrigacoes_financeiras_valor_devido_vigente CHECK (valor_devido_vigente >= 0)
);
