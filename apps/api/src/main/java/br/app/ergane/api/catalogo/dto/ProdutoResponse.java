package br.app.ergane.api.catalogo.dto;

import br.app.ergane.api.catalogo.model.Produto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ProdutoResponse(
    UUID id,
    String nome,
    String diferenciador,
    String descricao,
    BigDecimal precoVenda,
    BigDecimal custoUnitario,
    UUID categoriaId,
    LocalDate validade,
    Instant arquivadoEm,
    Long versao,
    Instant criadoEm
) {

    public static ProdutoResponse de(Produto produto) {
        return new ProdutoResponse(
            produto.getId(),
            produto.getNome(),
            produto.getDiferenciador(),
            produto.getDescricao(),
            produto.getPrecoVenda(),
            produto.getCustoUnitario(),
            produto.getCategoriaId(),
            produto.getValidade(),
            produto.getArquivadoEm(),
            produto.getVersao(),
            produto.getCriadoEm()
        );
    }

}
