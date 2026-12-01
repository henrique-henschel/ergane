package br.app.ergane.api.catalogo.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** UC03: só nome e preço são obrigatórios; custo ausente permanece ausente, não zero (RT04). */
public record ProdutoRequest(
    @NotBlank(message = "Erro! O nome é obrigatório.")
    @Size(max = 100, message = "Erro! O nome deve ter no máximo 100 caracteres.")
    String nome,

    @Size(max = 100, message = "Erro! O diferenciador deve ter no máximo 100 caracteres.")
    String diferenciador,

    @Size(max = 500, message = "Erro! A descrição deve ter no máximo 500 caracteres.")
    String descricao,

    // D02 pendente: preço zero aceito provisoriamente
    @NotNull(message = "Erro! O preço de venda é obrigatório.")
    @DecimalMin(value = "0.00", message = "Erro! O preço de venda não pode ser negativo.")
    @Digits(integer = 10, fraction = 2, message = "Erro! O preço de venda deve ter no máximo 2 casas decimais.")
    BigDecimal precoVenda,

    @DecimalMin(value = "0.00", message = "Erro! O custo não pode ser negativo.")
    @Digits(integer = 10, fraction = 2, message = "Erro! O custo deve ter no máximo 2 casas decimais.")
    BigDecimal custoUnitario,

    UUID categoriaId,

    LocalDate validade,

    @Pattern(regexp = "salgados|bebidas|doces|outros", message = "Erro! Escolha uma cor válida para o card.")
    String corCard
) {}
