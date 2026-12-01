package br.app.ergane.api.operacao.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/** UC17: solicitação para avançar a situação operacional da encomenda (D04). */
public record AlterarSituacaoEncomendaRequest(
        @NotBlank(message = "Erro! Informe a nova situação da encomenda.")
        @Pattern(regexp = "^(ABERTA|EM_PREPARACAO|PRONTA|ENTREGUE|CANCELADA)$",
                message = "Erro! Situação de encomenda inválida.")
        String situacaoDestino,

        @NotNull(message = "Erro! Informe a versão da encomenda.")
        Long versao
) {
}
