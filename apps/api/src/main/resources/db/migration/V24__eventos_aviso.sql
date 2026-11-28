-- EventoAviso (UC29, UC32): aviso calculado com a justificativa dos dados de origem
-- D10 pendente: repetição, periodicidade de avaliação e renovação do aviso

CREATE TABLE eventos_aviso (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    tipo VARCHAR(30) NOT NULL,
    chave_deduplicacao VARCHAR(200) NOT NULL,
    -- polimórfico: meta, produto ou outra origem do aviso, sem FK
    referencia_id UUID,
    calculado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    dados_justificativa JSONB NOT NULL,
    CONSTRAINT fk_eventos_aviso_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    -- UC29 CA3: reavaliar o mesmo evento não multiplica o aviso
    CONSTRAINT uq_eventos_aviso_conta_chave_deduplicacao UNIQUE (conta_id, chave_deduplicacao),
    CONSTRAINT ck_eventos_aviso_tipo CHECK (tipo IN ('META_ATINGIDA', 'SALDO_MINIMO')),
    CONSTRAINT ck_eventos_aviso_chave_deduplicacao_preenchida CHECK (btrim(chave_deduplicacao) <> '')
);
