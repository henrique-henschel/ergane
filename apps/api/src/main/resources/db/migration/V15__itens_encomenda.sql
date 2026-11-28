-- ItemEncomenda (UC14): detalhamento opcional do pedido; produto de catálogo é opcional
-- Tabela filha da encomenda: o isolamento por conta vem da encomenda (ADR de isolamento)

CREATE TABLE itens_encomenda (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    encomenda_id UUID NOT NULL,
    produto_id UUID,
    descricao_snapshot VARCHAR(200) NOT NULL,
    -- D02 pendente: fracionamento
    quantidade NUMERIC(12, 3),
    preco_unitario NUMERIC(12, 2),
    CONSTRAINT fk_itens_encomenda_encomenda
        FOREIGN KEY (encomenda_id)
        REFERENCES encomendas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_itens_encomenda_produto
        FOREIGN KEY (produto_id)
        REFERENCES produtos (id) ON DELETE RESTRICT,
    CONSTRAINT ck_itens_encomenda_descricao_snapshot_preenchida
        CHECK (btrim(descricao_snapshot) <> ''),
    CONSTRAINT ck_itens_encomenda_quantidade CHECK (quantidade IS NULL OR quantidade > 0),
    CONSTRAINT ck_itens_encomenda_preco_unitario CHECK (preco_unitario IS NULL OR preco_unitario >= 0)
);

CREATE INDEX idx_itens_encomenda_encomenda ON itens_encomenda (encomenda_id);
