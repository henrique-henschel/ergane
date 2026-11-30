package br.app.ergane.api.acompanhamento.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;

public record MetaDiariaResponse(LocalDate data, ZoneId fusoHorario, BigDecimal valorAlvo,
                                 BigDecimal valorRealizado, Long versao) {
}
