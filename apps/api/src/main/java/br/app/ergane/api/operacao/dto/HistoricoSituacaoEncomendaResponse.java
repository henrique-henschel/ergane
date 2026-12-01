package br.app.ergane.api.operacao.dto;

import java.time.Instant;
import java.util.UUID;

/** UC15/UC17: registro de alteração na trilha de auditoria da encomenda. */
public record HistoricoSituacaoEncomendaResponse(
        UUID id,
        Long versaoAnterior,
        Long versaoNova,
        String situacaoAnterior,
        String situacaoNova,
        UUID autorId,
        Instant ocorridaEm,
        String motivo
) {
}
