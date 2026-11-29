package br.app.ergane.api.catalogo.dto;

import br.app.ergane.api.catalogo.model.Categoria;

import java.time.Instant;
import java.util.UUID;

/** `quantidadeProdutos` conta só produtos ativos (os mesmos que aparecem no catálogo). */
public record CategoriaResponse(UUID id, String nome, Long versao, long quantidadeProdutos,
                                Instant criadoEm, Instant atualizadoEm) {

    public static CategoriaResponse de(Categoria categoria, long quantidadeProdutos) {
        return new CategoriaResponse(
            categoria.getId(),
            categoria.getNome(),
            categoria.getVersao(),
            quantidadeProdutos,
            categoria.getCriadoEm(),
            categoria.getAtualizadoEm()
        );
    }

}
