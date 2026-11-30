package br.app.ergane.api.vendas.registro.dto;

import br.app.ergane.api.compartilhado.model.FormaPagamento;
import br.app.ergane.api.compartilhado.model.Ocorrencia;
import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

/** Cada linha é registrada separadamente, inclusive quando um produto se repete. */
public record RegistrarVendaRequest(
        @NotNull(message = "Informe quando a venda ocorreu.") @Valid OcorrenciaRequest ocorrencia,
        @NotEmpty(message = "Adicione pelo menos um produto à venda.") List<@NotNull @Valid Item> itens,
        FormaPagamento formaPagamentoInformada,
        @JsonInclude(JsonInclude.Include.NON_NULL) @Valid LocalizacaoVendaRequest localizacao
) {
    public RegistrarVendaRequest(OcorrenciaRequest ocorrencia, List<Item> itens, FormaPagamento formaPagamento) {
        this(ocorrencia, itens, formaPagamento, null);
    }
    public record OcorrenciaRequest(
            @NotNull(message = "Informe a data da venda.") LocalDate data,
            LocalTime hora,
            ZoneId fuso
    ) {
        public Ocorrencia paraOcorrencia() {
            return new Ocorrencia(data, hora, fuso);
        }
    }

    public record Item(
            @NotNull(message = "Informe o produto do item.") UUID produtoId,
            @NotNull(message = "Informe a quantidade do item.")
            @Positive(message = "A quantidade deve ser maior que zero.")
            @Digits(integer = 9, fraction = 0, message = "Informe uma quantidade inteira de até nove dígitos.")
            BigDecimal quantidade,
            @NotNull(message = "Informe a versão do produto.")
            @PositiveOrZero(message = "A versão do produto deve ser maior ou igual a zero.")
            @Digits(integer = 19, fraction = 0, message = "Informe uma versão inteira do produto.")
            @DecimalMax(value = "9223372036854775807", message = "A versão do produto excede o limite permitido.")
            BigDecimal versaoProduto
    ) { }
}
