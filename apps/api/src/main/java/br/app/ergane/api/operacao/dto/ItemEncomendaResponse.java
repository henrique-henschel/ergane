package br.app.ergane.api.operacao.dto;

import br.app.ergane.api.operacao.model.ItemEncomenda;

import java.math.BigDecimal;
import java.util.UUID;

public record ItemEncomendaResponse(
        UUID id,
        UUID produtoId,
        String descricaoSnapshot,
        BigDecimal quantidade,
        BigDecimal precoUnitario
) {

    public static ItemEncomendaResponse de(ItemEncomenda item) {
        return new ItemEncomendaResponse(
                item.getId(),
                item.getProdutoId(),
                item.getDescricaoSnapshot(),
                item.getQuantidade(),
                item.getPrecoUnitario()
        );
    }

}
