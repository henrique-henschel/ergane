-- Produto (UC03–UC06): ficha atual do catálogo; vendas guardam snapshot próprio

CREATE TABLE produtos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    categoria_id UUID,
    nome VARCHAR(100) NOT NULL,
    diferenciador VARCHAR(100),
    descricao VARCHAR(500),
    -- D02 pendente: aceitação de preço zero
    preco_venda NUMERIC(12, 2) NOT NULL,
    -- custo ausente é diferente de custo zero (RT04)
    custo_unitario NUMERIC(12, 2),
    validade DATE,
    arquivado_em TIMESTAMPTZ,
    versao BIGINT NOT NULL DEFAULT 0,
    criado_por_id UUID NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_produtos_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_produtos_categoria
        FOREIGN KEY (conta_id, categoria_id)
        REFERENCES categorias (conta_id, id) ON DELETE RESTRICT,
    CONSTRAINT fk_produtos_criado_por
        FOREIGN KEY (criado_por_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT uq_produtos_conta_id UNIQUE (conta_id, id),
    CONSTRAINT ck_produtos_nome_preenchido CHECK (btrim(nome) <> ''),
    CONSTRAINT ck_produtos_diferenciador_preenchido
        CHECK (diferenciador IS NULL OR btrim(diferenciador) <> ''),
    CONSTRAINT ck_produtos_descricao_preenchida
        CHECK (descricao IS NULL OR btrim(descricao) <> ''),
    CONSTRAINT ck_produtos_preco_venda CHECK (preco_venda >= 0),
    CONSTRAINT ck_produtos_custo_unitario
        CHECK (custo_unitario IS NULL OR custo_unitario >= 0)
);

-- UC03 CA2: mesmo nome só com diferenciador distinto; arquivados liberam o nome
CREATE UNIQUE INDEX uq_produtos_conta_nome_diferenciador
    ON produtos (conta_id, lower(btrim(nome)), lower(btrim(coalesce(diferenciador, ''))))
    WHERE arquivado_em IS NULL;

CREATE INDEX idx_produtos_conta_categoria ON produtos (conta_id, categoria_id);
