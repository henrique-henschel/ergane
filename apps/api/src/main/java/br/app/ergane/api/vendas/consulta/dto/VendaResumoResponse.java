package br.app.ergane.api.vendas.consulta.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

/**
 * mostra os dados principais da venda na lista. {@code detalhada} indica que
 * existe pelo menos um item, mas nao garante que o historico esteja completo.
 * {@code itens} so vem preenchido quando a consulta pede {@code incluirItens=true}.
 */
public record VendaResumoResponse(
        UUID id,
        LocalDate dataOcorrencia,
        LocalTime horaOcorrencia,
        String fusoOcorrencia,
        BigDecimal valor,
        String origem,
        String situacao,
        boolean detalhada,
        String formaPagamentoInformada,
        @JsonInclude(JsonInclude.Include.NON_NULL)
        List<ItemVendaResponse> itens
) { }