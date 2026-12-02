package br.app.ergane.api.catalogo.dto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record MovimentoEstoqueRequest(
        @NotNull(message = "Informe a quantidade movimentada.")
        @Digits(integer = 9, fraction = 3, message = "Use até três casas decimais.")
        BigDecimal delta
) { }
