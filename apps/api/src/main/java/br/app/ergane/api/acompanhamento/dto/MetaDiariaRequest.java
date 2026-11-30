package br.app.ergane.api.acompanhamento.dto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MetaDiariaRequest(
        @NotNull(message = "Informe a data da meta.") LocalDate data,
        @NotNull(message = "Informe o valor da meta.")
        @Positive(message = "O valor da meta deve ser maior que zero.")
        @Digits(integer = 10, fraction = 2, message = "Informe até dez dígitos e duas casas decimais.")
        BigDecimal valorAlvo,
        @PositiveOrZero(message = "A versão da meta não pode ser negativa.") Long versao) {
}
