-- PreferenciaNotificacao (UC31): avisos opcionais habilitados por conta ou por usuário
-- D10 pendente: catálogo de tipos e canais (valores propostos); mensagens operacionais não são configuráveis

CREATE TABLE preferencias_notificacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conta_id UUID NOT NULL,
    usuario_id UUID,
    tipo VARCHAR(30) NOT NULL,
    canal VARCHAR(20) NOT NULL,
    habilitada BOOLEAN NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_preferencias_notificacao_conta
        FOREIGN KEY (conta_id)
        REFERENCES contas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_preferencias_notificacao_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT uq_preferencias_notificacao_escopo
        UNIQUE NULLS NOT DISTINCT (conta_id, usuario_id, tipo, canal),
    CONSTRAINT ck_preferencias_notificacao_tipo CHECK (tipo IN ('META_ATINGIDA', 'SALDO_MINIMO')),
    CONSTRAINT ck_preferencias_notificacao_canal CHECK (canal IN ('APLICATIVO', 'PUSH'))
);
