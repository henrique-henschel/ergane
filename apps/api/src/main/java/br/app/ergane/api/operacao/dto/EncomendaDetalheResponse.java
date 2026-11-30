package br.app.ergane.api.operacao.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * UC15–UC19: representação detalhada da encomenda com dados operacionais e financeiros separados.
 * Mantém compatibilidade com os campos de {@link EncomendaResponse} usados no UC14.
 */
public record EncomendaDetalheResponse(
        UUID id,
        UUID contaId,
        UUID autorId,
        String referenciaPedido,
        String contatoOpcional,
        String descricao,
        BigDecimal totalCombinado,
        LocalDate entregaPrevista,
        String situacao,
        boolean pendenteEntrega,
        UUID vendaGeradaId,
        Long versao,
        Instant criadaEm,
        List<ItemEncomendaResponse> itens,
        List<String> proximasSituacoesPermitidas,
        List<String> acoesDisponiveis,
        List<HistoricoSituacaoEncomendaResponse> historico,
        ResumoFinanceiroEncomendaResponse financeiro
) {
    public EncomendaDetalheResponse {
        itens = itens == null ? List.of() : List.copyOf(itens);
        proximasSituacoesPermitidas = proximasSituacoesPermitidas == null
                ? List.of()
                : List.copyOf(proximasSituacoesPermitidas);
        acoesDisponiveis = acoesDisponiveis == null
                ? List.of()
                : List.copyOf(acoesDisponiveis);
        historico = historico == null ? List.of() : List.copyOf(historico);
    }
}
