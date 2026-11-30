package br.app.ergane.api.declaracoesfinanceiras.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDate;

public record InformarRecebimentoRequest(
        @NotNull
        @DecimalMin("0.01")
        @Digits(integer = 10, fraction = 2)
        BigDecimal valor,
        @Pattern(regexp = "^(DINHEIRO|PIX|CARTAO_DEBITO|CARTAO_CREDITO|OUTRA)$")
        String formaInformada,
        @NotNull
        LocalDate dataOcorrencia
) {
}
