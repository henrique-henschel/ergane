package br.app.ergane.api.operacao.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * UC15: dados financeiros declarados para uma encomenda, separados do estado operacional (RT05).
 */
public record ResumoFinanceiroEncomendaResponse(
        UUID obrigacaoId,
        BigDecimal valorDevidoVigente,
        BigDecimal totalRecebido,
        BigDecimal totalDevolvido,
        BigDecimal saldoInformado,
        List<RecebimentoEncomendaResponse> recebimentos,
        List<DevolucaoEncomendaResponse> devolucoes
) {
    public ResumoFinanceiroEncomendaResponse {
        recebimentos = recebimentos == null ? List.of() : List.copyOf(recebimentos);
        devolucoes = devolucoes == null ? List.of() : List.copyOf(devolucoes);
    }
}
