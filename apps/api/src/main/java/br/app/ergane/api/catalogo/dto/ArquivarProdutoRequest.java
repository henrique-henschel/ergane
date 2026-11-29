package br.app.ergane.api.catalogo.dto;

import jakarta.validation.constraints.NotNull;

/** UC06: a versão lida pelo cliente impede arquivar com base em dados desatualizados (RT03). */
public record ArquivarProdutoRequest(
    @NotNull(message = "Erro! Informe a versão do produto.")
    Long versao
) {}
