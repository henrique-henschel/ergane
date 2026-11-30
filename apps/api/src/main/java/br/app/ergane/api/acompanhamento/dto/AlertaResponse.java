package br.app.ergane.api.acompanhamento.dto;

import br.app.ergane.api.acompanhamento.model.TipoAviso;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record AlertaResponse(
        UUID id, TipoAviso tipo, String titulo, String motivo, UUID referenciaId,
        Instant ocorridoEm, Instant avaliadoEm, LocalDate inicio, LocalDate fim,
        BigDecimal valorConsiderado, BigDecimal limite, Atualidade atualidade
) {
    public enum Atualidade { PENDENTE, DESATUALIZADO, REGISTRO_HISTORICO }
}
