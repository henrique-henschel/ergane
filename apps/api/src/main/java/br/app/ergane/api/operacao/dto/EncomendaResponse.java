package br.app.ergane.api.operacao.dto;

import br.app.ergane.api.operacao.model.Encomenda;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record EncomendaResponse(
        UUID id,
        UUID contaId,
        UUID autorId,
        String referenciaPedido,
        String contatoOpcional,
        String descricao,
        BigDecimal totalCombinado,
        LocalDate entregaPrevista,
        String situacao,
        UUID vendaGeradaId,
        Long versao,
        List<ItemEncomendaResponse> itens,
        Instant criadaEm
) {

    public static EncomendaResponse de(Encomenda encomenda) {
        return new EncomendaResponse(
                encomenda.getId(),
                encomenda.getContaId(),
                encomenda.getAutorId(),
                encomenda.getReferenciaPedido(),
                encomenda.getContatoOpcional(),
                encomenda.getDescricao(),
                encomenda.getTotalCombinado(),
                encomenda.getEntregaPrevista(),
                encomenda.getSituacao().name(),
                encomenda.getVendaGeradaId(),
                encomenda.getVersao(),
                encomenda.getItens().stream().map(ItemEncomendaResponse::de).toList(),
                encomenda.getCriadaEm()
        );
    }

}
