package br.app.ergane.api.consistencia.model;

/** Comandos que recebem identificador de operação nos contratos dos UCs (RT03). */
public enum TipoOperacao {
    CADASTRAR_PRODUTO,
    ARQUIVAR_PRODUTO,
    REGISTRAR_VENDA,
    CORRIGIR_VENDA,
    CANCELAR_VENDA,
    CADASTRAR_ENCOMENDA,
    EDITAR_ENCOMENDA,
    ALTERAR_SITUACAO_ENCOMENDA,
    CONCLUIR_ENCOMENDA,
    CANCELAR_ENCOMENDA,
    INFORMAR_RECEBIMENTO,
    INFORMAR_DEVOLUCAO,
    COMPLEMENTAR_PERIODO,
    RESOLVER_CONFLITO
}
