ALTER TABLE operacoes_idempotentes DROP CONSTRAINT ck_operacoes_idempotentes_tipo;
ALTER TABLE operacoes_idempotentes ADD CONSTRAINT ck_operacoes_idempotentes_tipo CHECK (tipo IN (
    'CADASTRAR_PRODUTO', 'ARQUIVAR_PRODUTO', 'REGISTRAR_VENDA', 'CORRIGIR_VENDA', 'CANCELAR_VENDA',
    'CADASTRAR_ENCOMENDA', 'EDITAR_ENCOMENDA', 'ALTERAR_SITUACAO_ENCOMENDA', 'CONCLUIR_ENCOMENDA',
    'CANCELAR_ENCOMENDA', 'INFORMAR_RECEBIMENTO', 'INFORMAR_DEVOLUCAO', 'COMPLEMENTAR_PERIODO',
    'RESOLVER_CONFLITO', 'MOVIMENTAR_ESTOQUE'
));

CREATE TABLE movimentacoes_estoque (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL REFERENCES contas (id) ON DELETE RESTRICT,
    produto_id UUID NOT NULL REFERENCES produtos (id) ON DELETE RESTRICT,
    autor_id UUID NOT NULL REFERENCES usuarios (id) ON DELETE RESTRICT,
    chave_operacao VARCHAR(100) NOT NULL,
    delta NUMERIC(12, 3) NOT NULL CHECK (delta <> 0),
    saldo_anterior NUMERIC(12, 3) NOT NULL,
    saldo_posterior NUMERIC(12, 3) NOT NULL,
    registrada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_movimentacoes_estoque_operacao UNIQUE (conta_id, chave_operacao)
);
