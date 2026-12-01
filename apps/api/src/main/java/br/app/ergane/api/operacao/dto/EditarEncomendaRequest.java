package br.app.ergane.api.operacao.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** UC16: substitui os dados editáveis da encomenda conferindo a versão atual (RT03). */
public record EditarEncomendaRequest(
        @NotBlank(message = "Erro! A referência do pedido é obrigatória.")
        @Size(max = 100, message = "Erro! A referência deve ter no máximo 100 caracteres.")
        String referenciaPedido,

        @Size(max = 100, message = "Erro! O contato deve ter no máximo 100 caracteres.")
        String contatoOpcional,

        @Size(max = 500, message = "Erro! A descrição deve ter no máximo 500 caracteres.")
        String descricao,

        @NotNull(message = "Erro! O total combinado é obrigatório.")
        @DecimalMin(value = "0.00", message = "Erro! O total combinado não pode ser negativo.")
        @Digits(integer = 10, fraction = 2, message = "Erro! O total deve ter no máximo 2 casas decimais.")
        BigDecimal totalCombinado,

        @NotNull(message = "Erro! A data de entrega prevista é obrigatória.")
        LocalDate entregaPrevista,

        @Valid
        List<ItemEncomendaRequest> itens,

        @NotNull(message = "Erro! Informe a versão da encomenda.")
        Long versao
) {
}
