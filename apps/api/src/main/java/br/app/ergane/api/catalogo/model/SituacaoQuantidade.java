package br.app.ergane.api.catalogo.model;

import java.math.BigDecimal;

/**
 * UC04: estado informado da quantidade do produto. Só descreve o que está registrado;
 * o que conta como "disponível para venda" (aviso/bloqueio) depende da D03.
 */
public enum SituacaoQuantidade {
    SEM_ACOMPANHAMENTO,
    /** Acompanhado, mas sem saldo informado: desconhecido não é zero (RT04). */
    SALDO_DESCONHECIDO,
    SEM_SALDO,
    COM_SALDO;

    public static SituacaoQuantidade de(AcompanhamentoQuantidade acompanhamento) {
        if (acompanhamento == null || !acompanhamento.isHabilitado()) {
            return SEM_ACOMPANHAMENTO;
        }
        BigDecimal saldo = acompanhamento.getSaldoReferencia();
        if (saldo == null) {
            return SALDO_DESCONHECIDO;
        }
        return saldo.signum() > 0 ? COM_SALDO : SEM_SALDO;
    }
}
