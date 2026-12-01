package br.app.ergane.api.operacao.dto;

import java.util.List;

/** UC15: resposta paginada da consulta de encomendas. */
public record ConsultaEncomendasResponse(
        List<EncomendaDetalheResponse> registros,
        int pagina,
        int tamanho,
        long totalRegistros,
        int totalPaginas
) {
    public ConsultaEncomendasResponse {
        registros = registros == null ? List.of() : List.copyOf(registros);
    }
}
