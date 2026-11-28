-- ItemVenda (UC09, RT02): retrato do item no momento da venda; mudar o catálogo não reescreve o passado
-- Tabela filha da venda: o isolamento por conta vem da venda (ADR de isolamento)

CREATE TABLE itens_venda (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    venda_id UUID NOT NULL,
    produto_id UUID NOT NULL,
    nome_snapshot VARCHAR(100) NOT NULL,
    diferenciador_snapshot VARCHAR(100),
    -- D02 pendente: fracionamento
    quantidade NUMERIC(12, 3) NOT NULL,
    preco_unitario_snapshot NUMERIC(12, 2) NOT NULL,
    custo_unitario_snapshot NUMERIC(12, 2),
    CONSTRAINT fk_itens_venda_venda
        FOREIGN KEY (venda_id)
        REFERENCES vendas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_itens_venda_produto
        FOREIGN KEY (produto_id)
        REFERENCES produtos (id) ON DELETE RESTRICT,
    CONSTRAINT ck_itens_venda_nome_snapshot_preenchido CHECK (btrim(nome_snapshot) <> ''),
    CONSTRAINT ck_itens_venda_diferenciador_snapshot_preenchido
        CHECK (diferenciador_snapshot IS NULL OR btrim(diferenciador_snapshot) <> ''),
    CONSTRAINT ck_itens_venda_quantidade CHECK (quantidade > 0),
    CONSTRAINT ck_itens_venda_preco_unitario_snapshot CHECK (preco_unitario_snapshot >= 0),
    CONSTRAINT ck_itens_venda_custo_unitario_snapshot
        CHECK (custo_unitario_snapshot IS NULL OR custo_unitario_snapshot >= 0)
);

CREATE INDEX idx_itens_venda_venda ON itens_venda (venda_id);
CREATE INDEX idx_itens_venda_produto ON itens_venda (produto_id);
