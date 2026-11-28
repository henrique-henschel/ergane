package br.app.ergane.api.consistencia.model;

/** Entidades versionadas cujas alterações relevantes entram na trilha de auditoria (RT02). */
public enum TipoEntidadeAuditada {
    PRODUTO,
    CATEGORIA,
    ACOMPANHAMENTO_QUANTIDADE,
    VENDA,
    ENCOMENDA,
    COMPLEMENTO_AGREGADO,
    OBRIGACAO_FINANCEIRA,
    META_VENDAS,
    PREFERENCIA_NOTIFICACAO
}
