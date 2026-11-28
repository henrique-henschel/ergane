-- OperacaoIdempotente (RT03): mesma chave e conteúdo produzem um único efeito e o mesmo resultado

CREATE TABLE operacoes_idempotentes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    chave VARCHAR(100) NOT NULL,
    tipo VARCHAR(40) NOT NULL,
    hash_conteudo VARCHAR(128) NOT NULL,
    estado VARCHAR(20) NOT NULL,
    -- polimórfico: id do registro produzido, sem FK
    resultado_id UUID,
    resposta_canonica JSONB,
    registrada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_operacoes_idempotentes_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT uq_operacoes_idempotentes_conta_chave UNIQUE (conta_id, chave),
    CONSTRAINT ck_operacoes_idempotentes_chave_preenchida CHECK (btrim(chave) <> ''),
    CONSTRAINT ck_operacoes_idempotentes_hash_conteudo_preenchido CHECK (btrim(hash_conteudo) <> ''),
    CONSTRAINT ck_operacoes_idempotentes_tipo CHECK (tipo IN (
        'CADASTRAR_PRODUTO', 'ARQUIVAR_PRODUTO',
        'REGISTRAR_VENDA', 'CORRIGIR_VENDA', 'CANCELAR_VENDA',
        'CADASTRAR_ENCOMENDA', 'EDITAR_ENCOMENDA', 'ALTERAR_SITUACAO_ENCOMENDA',
        'CONCLUIR_ENCOMENDA', 'CANCELAR_ENCOMENDA',
        'INFORMAR_RECEBIMENTO', 'INFORMAR_DEVOLUCAO',
        'COMPLEMENTAR_PERIODO', 'RESOLVER_CONFLITO'
    )),
    CONSTRAINT ck_operacoes_idempotentes_estado
        CHECK (estado IN ('EM_PROCESSAMENTO', 'CONCLUIDA', 'REJEITADA'))
);
