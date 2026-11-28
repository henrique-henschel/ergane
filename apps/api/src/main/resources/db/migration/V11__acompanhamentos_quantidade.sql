-- AcompanhamentoQuantidade (UC08): controle opcional de saldo por produto
-- D03 pendente: movimentações, sinal do saldo e responsável pela política

CREATE TABLE acompanhamentos_quantidade (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    produto_id UUID NOT NULL,
    habilitado BOOLEAN NOT NULL,
    -- saldo ausente é desconhecido, não zero (RT04); D02 pendente: fracionamento
    saldo_referencia NUMERIC(12, 3),
    data_referencia DATE,
    politica_insuficiencia VARCHAR(20),
    limite_minimo NUMERIC(12, 3),
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_acompanhamentos_quantidade_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_acompanhamentos_quantidade_produto
        FOREIGN KEY (conta_id, produto_id)
        REFERENCES produtos (conta_id, id) ON DELETE RESTRICT,
    CONSTRAINT uq_acompanhamentos_quantidade_produto UNIQUE (produto_id),
    -- UC08: saldo informado exige data de referência
    CONSTRAINT ck_acompanhamentos_quantidade_referencia
        CHECK (saldo_referencia IS NULL OR data_referencia IS NOT NULL),
    CONSTRAINT ck_acompanhamentos_quantidade_politica
        CHECK (politica_insuficiencia IS NULL OR politica_insuficiencia IN ('AVISO', 'BLOQUEIO')),
    CONSTRAINT ck_acompanhamentos_quantidade_limite_minimo
        CHECK (limite_minimo IS NULL OR limite_minimo >= 0)
);
