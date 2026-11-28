package br.app.ergane.api.operacao.model;

/** Proposta de ciclo da encomenda (aberta → em preparação → pronta → entregue; cancelada). D04 pendente. */
public enum SituacaoEncomenda {
    ABERTA,
    EM_PREPARACAO,
    PRONTA,
    ENTREGUE,
    CANCELADA
}
