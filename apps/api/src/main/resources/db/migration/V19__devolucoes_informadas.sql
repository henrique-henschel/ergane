-- DevolucaoInformada (UC21): devolução feita fora da Ergane; nenhum dinheiro é transferido pelo sistema
-- D05 pendente: limite devolvível, vínculo com o recebimento de origem e efeito no ranking

CREATE TABLE devolucoes_informadas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    obrigacao_id UUID NOT NULL,
    recebimento_origem_id UUID,
    autor_id UUID NOT NULL,
    valor NUMERIC(12, 2) NOT NULL,
    motivo VARCHAR(500) NOT NULL,
    ocorrencia_data DATE NOT NULL,
    ocorrencia_hora TIME,
    ocorrencia_fuso VARCHAR(64),
    registrada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_devolucoes_informadas_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_devolucoes_informadas_obrigacao
        FOREIGN KEY (conta_id, obrigacao_id)
        REFERENCES obrigacoes_financeiras (conta_id, id) ON DELETE RESTRICT,
    CONSTRAINT fk_devolucoes_informadas_recebimento_origem
        FOREIGN KEY (conta_id, recebimento_origem_id)
        REFERENCES recebimentos_informados (conta_id, id) ON DELETE RESTRICT,
    CONSTRAINT fk_devolucoes_informadas_autor
        FOREIGN KEY (autor_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT ck_devolucoes_informadas_valor CHECK (valor > 0),
    CONSTRAINT ck_devolucoes_informadas_motivo_preenchido CHECK (btrim(motivo) <> ''),
    CONSTRAINT ck_devolucoes_informadas_ocorrencia_fuso_preenchido
        CHECK (ocorrencia_fuso IS NULL OR btrim(ocorrencia_fuso) <> '')
);

CREATE INDEX idx_devolucoes_informadas_conta_obrigacao
    ON devolucoes_informadas (conta_id, obrigacao_id);
CREATE INDEX idx_devolucoes_informadas_conta_ocorrencia
    ON devolucoes_informadas (conta_id, ocorrencia_data);
