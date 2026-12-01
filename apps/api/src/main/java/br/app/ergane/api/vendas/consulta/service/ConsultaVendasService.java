package br.app.ergane.api.vendas.consulta.service;

import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.operacao.model.SituacaoVenda;
import br.app.ergane.api.vendas.consulta.dto.CoberturaHistoricoResponse;
import br.app.ergane.api.vendas.consulta.dto.ConsultaVendasFiltro;
import br.app.ergane.api.vendas.consulta.dto.ConsultaVendasResponse;
import br.app.ergane.api.vendas.consulta.dto.ItemVendaResponse;
import br.app.ergane.api.vendas.consulta.dto.VendaDetalheResponse;
import br.app.ergane.api.vendas.consulta.dto.VendaResumoResponse;
import br.app.ergane.api.vendas.consulta.repository.ConsultaVendasRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * cuida das consultas de venda, usa o negocio do usuario e prepara os dados
 * para enviar pela api.
 */
@Service
public class ConsultaVendasService {

    private final ConsultaVendasRepository consultaVendasRepository;
    private final ContextoConta contextoConta;

    public ConsultaVendasService(ConsultaVendasRepository consultaVendasRepository,
                                 ContextoConta contextoConta) {
        this.consultaVendasRepository = consultaVendasRepository;
        this.contextoConta = contextoConta;
    }

    @Transactional(readOnly = true)
    public BigDecimal totalValidoNoDia(LocalDate data) {
        Objects.requireNonNull(data, "A data de ocorrência é obrigatória.");
        var filtro = new ConsultaVendasFiltro(data, data, null, SituacaoVenda.VALIDA.name(),
                null, null, null, null);
        return consultaVendasRepository.somar(contextoConta.getContaId(), filtro);
    }

    /**
     * com {@code incluirItens}, traz os itens de todas as vendas da pagina em uma unica consulta,
     * evitando uma chamada de detalhe por venda no app.
     */
    @Transactional(readOnly = true)
    public ConsultaVendasResponse listar(ConsultaVendasFiltro filtro, boolean incluirItens) {
        UUID contaId = contextoConta.getContaId();
        var pagina = consultaVendasRepository.consultar(contaId, filtro);
        Map<UUID, List<ConsultaVendasRepository.ItemLinha>> itens = incluirItens
                ? consultaVendasRepository.listarItensDasVendas(contaId,
                        pagina.registros().stream().map(ConsultaVendasRepository.VendaResumoLinha::id).toList())
                : null;
        List<VendaResumoResponse> registros = pagina.registros().stream()
                .map(linha -> new VendaResumoResponse(linha.id(), linha.dataOcorrencia(),
                        linha.horaOcorrencia(), linha.fusoOcorrencia(), linha.valor(),
                        linha.origem(), linha.situacao(), linha.detalhada(),
                        linha.formaPagamentoInformada(),
                        itens == null ? null : itens.getOrDefault(linha.id(), List.of()).stream()
                                .map(ConsultaVendasService::paraResposta).toList()))
                .toList();
        return new ConsultaVendasResponse(registros, pagina.pagina(), pagina.tamanho(),
                pagina.totalRegistros(), pagina.totalPaginas(), CoberturaHistoricoResponse.desconhecida());
    }

    @Transactional(readOnly = true)
    public VendaDetalheResponse detalhar(UUID vendaId) {
        UUID contaId = contextoConta.getContaId();
        var linha = consultaVendasRepository.buscarDetalhe(contaId, vendaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Erro! Venda não encontrada."));
        List<ItemVendaResponse> itens = consultaVendasRepository.listarItens(contaId, vendaId).stream()
                .map(ConsultaVendasService::paraResposta)
                .toList();
        var posicao = linha.localizacao();
        var localizacao = posicao == null ? null : new VendaDetalheResponse.Localizacao(
                posicao.latitude(), posicao.longitude(), posicao.precisaoMetros(), posicao.capturadaEm(),
                "DISPOSITIVO");
        return new VendaDetalheResponse(linha.id(), linha.dataOcorrencia(), linha.horaOcorrencia(),
                linha.fusoOcorrencia(), linha.totalRegistrado(), linha.totalRecebido(), linha.saldoEmAberto(),
                linha.origem(), linha.situacao(), linha.formaPagamentoInformada(),
                linha.encomendaOrigemId(), !itens.isEmpty(), itens,
                CoberturaHistoricoResponse.desconhecida(), localizacao);
    }

    private static ItemVendaResponse paraResposta(ConsultaVendasRepository.ItemLinha item) {
        return new ItemVendaResponse(item.id(), item.produtoId(), item.nome(),
                item.diferenciador(), item.quantidade(), item.precoUnitario(), item.custoUnitario());
    }
}
