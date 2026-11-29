package br.app.ergane.api.operacao.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.UUID;

public record ItemEncomendaRequest(

        UUID produtoId,

        @NotBlank(message = "Erro! A descrição do item é obrigatória.")
        @Size(max = 200, message = "Erro! A descrição do item deve ter no máximo 200 caracteres.")
        String descricaoSnapshot,

        @DecimalMin(value = "0.000", message = "Erro! A quantidade não pode ser negativa.")
        @Digits(integer = 9, fraction = 3, message = "Erro! A quantidade deve ter no máximo 3 casas decimais.")
        BigDecimal quantidade,

        @DecimalMin(value = "0.00", message = "Erro! O preço unitário não pode ser negativo.")
        @Digits(integer = 10, fraction = 2, message = "Erro! O preço deve ter no máximo 2 casas decimais.")
        BigDecimal precoUnitario

) {}
