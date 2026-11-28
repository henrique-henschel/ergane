package br.app.ergane.api.consistencia.model;

/**
 * RT03: em processamento (timeout exige consultar/repetir), concluída (repetição devolve o
 * mesmo resultado) ou rejeitada (mudança de conteúdo exige nova operação).
 */
public enum EstadoOperacao {
    EM_PROCESSAMENTO,
    CONCLUIDA,
    REJEITADA
}
