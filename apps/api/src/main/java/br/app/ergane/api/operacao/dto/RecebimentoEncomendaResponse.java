package br.app.ergane.api.operacao.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

/** UC15: recebimento informado vinculado à obrigação financeira da encomenda. */
public record RecebimentoEncomendaResponse(
        UUID id,
        UUID autorId,
        BigDecimal valor,
        String formaInformada,
        LocalDate dataOcorrencia,
        LocalTime horaOcorrencia,
        String fusoOcorrencia,
        Instant registradoEm
) {
}
