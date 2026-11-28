-- Encomenda (UC14–UC19): pedido futuro; uma descrição basta, sem itens de catálogo

CREATE TABLE encomendas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    autor_id UUID NOT NULL,
    referencia_pedido VARCHAR(100) NOT NULL,
    contato_opcional VARCHAR(100),
    descricao VARCHAR(500),
    total_combinado NUMERIC(12, 2) NOT NULL,
    entrega_prevista DATE NOT NULL,
    -- D04 pendente: estados e transições propostos
    situacao VARCHAR(20) NOT NULL,
    venda_gerada_id UUID,
    versao BIGINT NOT NULL DEFAULT 0,
    criada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_encomendas_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_encomendas_autor
        FOREIGN KEY (autor_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT fk_encomendas_venda_gerada
        FOREIGN KEY (conta_id, venda_gerada_id)
        REFERENCES vendas (conta_id, id) ON DELETE RESTRICT,
    CONSTRAINT uq_encomendas_conta_id UNIQUE (conta_id, id),
    -- UC18: conversão única
    CONSTRAINT uq_encomendas_venda_gerada UNIQUE (venda_gerada_id),
    CONSTRAINT ck_encomendas_referencia_pedido_preenchida CHECK (btrim(referencia_pedido) <> ''),
    CONSTRAINT ck_encomendas_contato_opcional_preenchido
        CHECK (contato_opcional IS NULL OR btrim(contato_opcional) <> ''),
    CONSTRAINT ck_encomendas_descricao_preenchida
        CHECK (descricao IS NULL OR btrim(descricao) <> ''),
    CONSTRAINT ck_encomendas_total_combinado CHECK (total_combinado >= 0),
    CONSTRAINT ck_encomendas_situacao
        CHECK (situacao IN ('ABERTA', 'EM_PREPARACAO', 'PRONTA', 'ENTREGUE', 'CANCELADA'))
);

CREATE INDEX idx_encomendas_conta_entrega_prevista ON encomendas (conta_id, entrega_prevista);

-- Fecha a referência circular venda -> encomenda de origem
ALTER TABLE vendas
    ADD CONSTRAINT fk_vendas_encomenda_origem
        FOREIGN KEY (conta_id, encomenda_origem_id)
        REFERENCES encomendas (conta_id, id) ON DELETE RESTRICT;
