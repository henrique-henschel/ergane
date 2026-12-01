package br.app.ergane.api.operacao.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** UC19: solicitação para cancelar encomenda com confirmação explícita e motivo opcional (D04/RT02). */
public record CancelarEncomendaRequest(
        @NotNull(message = "Erro! Informe a versão da encomenda.")
        Long versao,

        @Size(max = 500, message = "Erro! O motivo deve ter no máximo 500 caracteres.")
        String motivo,

        Boolean confirmado
) {
    public boolean isConfirmadoEfetivo() {
        return confirmado == null || confirmado;
    }
}
