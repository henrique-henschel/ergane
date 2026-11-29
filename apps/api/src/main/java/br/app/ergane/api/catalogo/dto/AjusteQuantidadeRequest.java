package br.app.ergane.api.catalogo.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/** Atualiza o saldo de estoque do produto; garante valor não negativo e até 3 casas decimais. */
public record AjusteQuantidadeRequest(
    @NotNull(message = "Erro! Informe a quantidade do estoque.")
    @DecimalMin(value = "0", message = "Erro! A quantidade do estoque não pode ser negativa.")
    @Digits(integer = 9, fraction = 3, message = "Erro! A quantidade do estoque deve ter no máximo 3 casas decimais.")
    BigDecimal saldo
) {}
