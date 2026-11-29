package br.app.ergane.api.vendas.registro.dto;

import br.app.ergane.api.operacao.model.ItemVenda;
import br.app.ergane.api.operacao.model.SituacaoVenda;
import br.app.ergane.api.operacao.model.Venda;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record VendaRegistradaResponse(
        UUID id,
        BigDecimal totalRegistrado,
        SituacaoVenda situacao,
        Long versao,
        List<Item> itens
) {
    public VendaRegistradaResponse {
        itens = List.copyOf(itens);
    }

    public static VendaRegistradaResponse de(Venda venda) {
        return new VendaRegistradaResponse(venda.getId(), venda.getTotalRegistrado(), venda.getSituacao(),
                venda.getVersao(), venda.getItens().stream().map(Item::de).toList());
    }

    public record Item(
            UUID id,
            UUID produtoId,
            String nome,
            String diferenciador,
            BigDecimal quantidade,
            BigDecimal precoUnitario,
            BigDecimal custoUnitario,
            BigDecimal subtotal
    ) {
        private static Item de(ItemVenda item) {
            return new Item(item.getId(), item.getProdutoId(), item.getNomeSnapshot(), item.getDiferenciadorSnapshot(),
                    item.getQuantidade(), item.getPrecoUnitarioSnapshot(), item.getCustoUnitarioSnapshot(),
                    item.getQuantidade().multiply(item.getPrecoUnitarioSnapshot()));
        }
    }
}
