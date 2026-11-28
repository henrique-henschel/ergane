package br.app.ergane.api.operacao.model;

/**
 * Como a venda chegou ao registro: atendimento (UC09), sem conexão (UC33),
 * conclusão de encomenda (UC18) ou complemento detalhado retroativo (UC24). D06 pendente.
 */
public enum OrigemVenda {
    ATENDIMENTO,
    OFFLINE,
    ENCOMENDA,
    COMPLEMENTO
}
