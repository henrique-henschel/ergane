-- RecebimentoInformado (UC20): declaração do vendedor, não confirmação bancária (RT05)

CREATE TABLE recebimentos_informados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    obrigacao_id UUID NOT NULL,
    autor_id UUID NOT NULL,
    valor NUMERIC(12, 2) NOT NULL,
    -- forma ausente = não informada (UC20 CA3); valores propostos
    forma_informada VARCHAR(20),
    ocorrencia_data DATE NOT NULL,
    ocorrencia_hora TIME,
    ocorrencia_fuso VARCHAR(64),
    -- D11 pendente: instante de registro de recebimentos informados offline
    registrado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_recebimentos_informados_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_recebimentos_informados_obrigacao
        FOREIGN KEY (conta_id, obrigacao_id)
        REFERENCES obrigacoes_financeiras (conta_id, id) ON DELETE RESTRICT,
    CONSTRAINT fk_recebimentos_informados_autor
        FOREIGN KEY (autor_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT uq_recebimentos_informados_conta_id UNIQUE (conta_id, id),
    CONSTRAINT ck_recebimentos_informados_valor CHECK (valor > 0),
    CONSTRAINT ck_recebimentos_informados_forma_informada
        CHECK (forma_informada IS NULL OR forma_informada IN (
            'DINHEIRO', 'PIX', 'CARTAO_DEBITO', 'CARTAO_CREDITO', 'OUTRA'
        )),
    CONSTRAINT ck_recebimentos_informados_ocorrencia_fuso_preenchido
        CHECK (ocorrencia_fuso IS NULL OR btrim(ocorrencia_fuso) <> '')
);

CREATE INDEX idx_recebimentos_informados_conta_obrigacao
    ON recebimentos_informados (conta_id, obrigacao_id);
CREATE INDEX idx_recebimentos_informados_conta_ocorrencia
    ON recebimentos_informados (conta_id, ocorrencia_data);
