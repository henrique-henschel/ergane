package br.app.ergane.api.compartilhado.model;

/**
 * Forma de pagamento informada pelo vendedor; ausência significa "não informada",
 * nunca dinheiro presumido (UC11). Valores propostos, ainda sem decisão da equipe.
 */
public enum FormaPagamento {
    DINHEIRO,
    PIX,
    CARTAO_DEBITO,
    CARTAO_CREDITO,
    OUTRA
}
