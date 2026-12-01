package br.app.ergane.api.operacao.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

/** UC15: devolução informada vinculada à obrigação financeira da encomenda. */
public record DevolucaoEncomendaResponse(
        UUID id,
        UUID recebimentoOrigemId,
        UUID autorId,
        BigDecimal valor,
        String motivo,
        LocalDate dataOcorrencia,
        LocalTime horaOcorrencia,
        String fusoOcorrencia,
        Instant registradaEm
) {
}
