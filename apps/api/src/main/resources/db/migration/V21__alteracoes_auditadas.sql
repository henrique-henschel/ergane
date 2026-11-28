-- AlteracaoAuditada (RT02, UC12/UC16/UC24): valores anteriores/posteriores, autor e instante, sem apagar o original

CREATE TABLE alteracoes_auditadas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    entidade_tipo VARCHAR(40) NOT NULL,
    -- polimórfico: id da entidade alterada, sem FK
    entidade_id UUID NOT NULL,
    versao_anterior BIGINT,
    versao_nova BIGINT NOT NULL,
    valores_anteriores JSONB,
    valores_posteriores JSONB,
    autor_id UUID NOT NULL,
    ocorrida_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    motivo VARCHAR(500),
    CONSTRAINT fk_alteracoes_auditadas_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_alteracoes_auditadas_autor
        FOREIGN KEY (autor_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT ck_alteracoes_auditadas_entidade_tipo CHECK (entidade_tipo IN (
        'PRODUTO', 'CATEGORIA', 'ACOMPANHAMENTO_QUANTIDADE',
        'VENDA', 'ENCOMENDA', 'COMPLEMENTO_AGREGADO',
        'OBRIGACAO_FINANCEIRA', 'META_VENDAS', 'PREFERENCIA_NOTIFICACAO'
    )),
    CONSTRAINT ck_alteracoes_auditadas_versoes
        CHECK (versao_anterior IS NULL OR versao_nova > versao_anterior),
    CONSTRAINT ck_alteracoes_auditadas_motivo_preenchido
        CHECK (motivo IS NULL OR btrim(motivo) <> '')
);

CREATE INDEX idx_alteracoes_auditadas_conta_entidade
    ON alteracoes_auditadas (conta_id, entidade_tipo, entidade_id);
