package br.app.ergane.api.catalogo.dto;

import java.util.List;

/** UC04: uma página da listagem de produtos (mesmo formato da consulta de vendas). */
public record ProdutosPaginaResponse(
    List<ProdutoResponse> registros,
    int pagina,
    int tamanho,
    long totalRegistros,
    int totalPaginas
) {

    public ProdutosPaginaResponse {
        registros = List.copyOf(registros);
    }

}
