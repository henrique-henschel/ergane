package br.app.ergane.api.operacao.dto;

import br.app.ergane.api.compartilhado.model.FormaPagamento;
import br.app.ergane.api.compartilhado.model.Ocorrencia;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

/** UC18: solicitação para concluir encomenda e vincular a venda gerada (D04/D05). */
public record ConcluirEncomendaRequest(
        @NotNull(message = "Erro! Informe a versão da encomenda.")
        Long versao,

        @NotNull(message = "Erro! Informe quando a conclusão ocorreu.")
        @Valid
        OcorrenciaRequest ocorrencia,

        FormaPagamento formaPagamentoInformada
) {
    public record OcorrenciaRequest(
            @NotNull(message = "Erro! Informe a data da conclusão.")
            LocalDate data,
            LocalTime hora,
            ZoneId fuso
    ) {
        public Ocorrencia paraOcorrencia() {
            return new Ocorrencia(data, hora, fuso);
        }
    }
}
