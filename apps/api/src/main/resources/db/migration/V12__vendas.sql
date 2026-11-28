-- Venda (UC09–UC13): registro da venda, que não prova recebimento (RT05)

CREATE TABLE vendas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    autor_id UUID NOT NULL,
    -- Ocorrencia: data sem horário não vira meia-noite fictícia (RT02)
    ocorrencia_data DATE NOT NULL,
    ocorrencia_hora TIME,
    ocorrencia_fuso VARCHAR(64),
    -- D11 pendente: instante de registro de vendas feitas offline
    registrada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- D07 pendente
    situacao VARCHAR(20) NOT NULL,
    -- D06 pendente
    origem VARCHAR(20) NOT NULL,
    total_registrado NUMERIC(12, 2) NOT NULL,
    -- forma ausente = não informada, nunca dinheiro presumido (UC11); valores propostos
    forma_pagamento_informada VARCHAR(20),
    -- FK criada junto com a tabela de encomendas
    encomenda_origem_id UUID,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_vendas_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_vendas_autor
        FOREIGN KEY (autor_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT uq_vendas_conta_id UNIQUE (conta_id, id),
    -- UC18: uma encomenda gera no máximo uma venda
    CONSTRAINT uq_vendas_encomenda_origem UNIQUE (encomenda_origem_id),
    CONSTRAINT ck_vendas_ocorrencia_fuso_preenchido
        CHECK (ocorrencia_fuso IS NULL OR btrim(ocorrencia_fuso) <> ''),
    CONSTRAINT ck_vendas_situacao CHECK (situacao IN ('VALIDA', 'CANCELADA')),
    CONSTRAINT ck_vendas_origem
        CHECK (origem IN ('ATENDIMENTO', 'OFFLINE', 'ENCOMENDA', 'COMPLEMENTO')),
    CONSTRAINT ck_vendas_total_registrado CHECK (total_registrado >= 0),
    CONSTRAINT ck_vendas_forma_pagamento_informada
        CHECK (forma_pagamento_informada IS NULL OR forma_pagamento_informada IN (
            'DINHEIRO', 'PIX', 'CARTAO_DEBITO', 'CARTAO_CREDITO', 'OUTRA'
        ))
);

CREATE INDEX idx_vendas_conta_ocorrencia ON vendas (conta_id, ocorrencia_data);
