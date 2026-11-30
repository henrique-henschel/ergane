package br.app.ergane.api.declaracoesfinanceiras.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record RecebimentoInformadoResponse(
        UUID recebimentoId,
        String situacao,
        BigDecimal totalRecebido,
        BigDecimal saldoEmAberto
) {
}
