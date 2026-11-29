package br.app.ergane.api.catalogo.dto;

import br.app.ergane.api.catalogo.model.AcompanhamentoQuantidade;
import br.app.ergane.api.catalogo.model.SituacaoQuantidade;

import java.math.BigDecimal;
import java.time.LocalDate;

/** UC04: situação da quantidade; campos nulos significam "não informado", nunca zero. */
public record QuantidadeResponse(
    SituacaoQuantidade situacao,
    BigDecimal saldoReferencia,
    LocalDate dataReferencia,
    BigDecimal limiteMinimo
) {

    public static QuantidadeResponse de(AcompanhamentoQuantidade acompanhamento) {
        SituacaoQuantidade situacao = SituacaoQuantidade.de(acompanhamento);
        if (situacao == SituacaoQuantidade.SEM_ACOMPANHAMENTO) {
            return new QuantidadeResponse(situacao, null, null, null);
        }
        return new QuantidadeResponse(situacao, acompanhamento.getSaldoReferencia(),
                acompanhamento.getDataReferencia(), acompanhamento.getLimiteMinimo());
    }

}
