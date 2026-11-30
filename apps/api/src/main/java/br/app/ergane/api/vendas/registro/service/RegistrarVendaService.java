package br.app.ergane.api.vendas.registro.service;

import br.app.ergane.api.catalogo.model.Produto;
import br.app.ergane.api.catalogo.service.ProdutoService;
import br.app.ergane.api.compartilhado.model.FormaPagamento;
import br.app.ergane.api.compartilhado.model.Ocorrencia;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.consistencia.model.TipoEntidadeAuditada;
import br.app.ergane.api.consistencia.model.TipoOperacao;
import br.app.ergane.api.consistencia.service.AlteracaoAuditadaService;
import br.app.ergane.api.consistencia.service.OperacaoIdempotenteService;
import br.app.ergane.api.operacao.model.ItemVenda;
import br.app.ergane.api.operacao.model.OrigemVenda;
import br.app.ergane.api.operacao.model.SituacaoVenda;
import br.app.ergane.api.operacao.model.Venda;
import br.app.ergane.api.vendas.registro.dto.RegistrarVendaRequest;
import br.app.ergane.api.vendas.registro.dto.VendaRegistradaResponse;
import br.app.ergane.api.vendas.registro.exception.RegistroVendaException;
import br.app.ergane.api.vendas.registro.repository.VendaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class RegistrarVendaService {

    private static final BigDecimal TOTAL_MAXIMO = new BigDecimal("9999999999.99");

    private final VendaRepository vendas;
    private final ProdutoService produtos;
    private final ContextoConta contextoConta;
    private final OperacaoIdempotenteService operacoes;
    private final AlteracaoAuditadaService auditoria;

    public RegistrarVendaService(VendaRepository vendas, ProdutoService produtos, ContextoConta contextoConta,
                                  OperacaoIdempotenteService operacoes, AlteracaoAuditadaService auditoria) {
        this.vendas = vendas;
        this.produtos = produtos;
        this.contextoConta = contextoConta;
        this.operacoes = operacoes;
        this.auditoria = auditoria;
    }

    @Transactional
    public VendaRegistradaResponse registrar(RegistrarVendaRequest dados, String chaveOperacao, UUID autorId) {
        return operacoes.executar(TipoOperacao.REGISTRAR_VENDA, chaveOperacao, dados, VendaRegistradaResponse.class,
                () -> persistir(dados, autorId), VendaRegistradaResponse::id);
    }

    private VendaRegistradaResponse persistir(RegistrarVendaRequest dados, UUID autorId) {
        Set<UUID> ids = dados.itens().stream().map(RegistrarVendaRequest.Item::produtoId).collect(Collectors.toSet());
        Map<UUID, Produto> produtosPorId = produtos.buscarParaVenda(ids);
        if (produtosPorId.size() != ids.size()) {
            throw new RegistroVendaException(HttpStatus.NOT_FOUND, "PRODUTO_INDISPONIVEL", "itens",
                    "Um ou mais produtos da venda não estão disponíveis nesta conta.");
        }

        BigDecimal total = new BigDecimal("0.00");
        List<ItemVenda> itens = new ArrayList<>(dados.itens().size());
        for (int indice = 0; indice < dados.itens().size(); indice++) {
            RegistrarVendaRequest.Item item = dados.itens().get(indice);
            Produto produto = produtosPorId.get(item.produtoId());
            validarProduto(produto, item, indice);
            total = total.add(produto.getPrecoVenda().multiply(item.quantidade()));
            itens.add(new ItemVenda(produto.getId(), produto.getNome(), produto.getDiferenciador(),
                    item.quantidade(), produto.getPrecoVenda(), produto.getCustoUnitario()));
        }
        if (total.compareTo(TOTAL_MAXIMO) > 0) {
            throw new RegistroVendaException(HttpStatus.BAD_REQUEST, "TOTAL_VENDA_EXCEDIDO", "itens",
                    "O total da venda excede o limite permitido.");
        }

        Ocorrencia ocorrencia = dados.ocorrencia().paraOcorrencia();
        Venda venda = vendas.saveAndFlush(new Venda(contextoConta.getContaId(), autorId, ocorrencia,
                SituacaoVenda.VALIDA, OrigemVenda.ATENDIMENTO, total, dados.formaPagamentoInformada(), null, itens,
                dados.localizacao() == null ? null : dados.localizacao().paraModelo()));

        // Baixa do estoque: agrupa as quantidades por produto e subtrai do saldo
        Map<UUID, BigDecimal> quantidadesPorProduto = new java.util.HashMap<>();
        for (RegistrarVendaRequest.Item item : dados.itens()) {
            quantidadesPorProduto.merge(item.produtoId(), item.quantidade(), BigDecimal::add);
        }
        produtos.baixarEstoque(quantidadesPorProduto);

        VendaRegistradaResponse resultado = VendaRegistradaResponse.de(venda);
        auditoria.registrarCriacao(TipoEntidadeAuditada.VENDA, venda.getId(), venda.getVersao(), autorId,
                new CriacaoAuditada(ocorrencia, venda.getOrigem(), venda.getFormaPagamentoInformada(), resultado));
        return resultado;
    }

    private static void validarProduto(Produto produto, RegistrarVendaRequest.Item item, int indice) {
        String campo = "itens[" + indice + "].";
        if (produto.getArquivadoEm() != null) {
            throw new RegistroVendaException(HttpStatus.CONFLICT, "PRODUTO_ARQUIVADO", campo + "produtoId",
                    "Um produto do carrinho foi arquivado. Revise os itens antes de confirmar.");
        }
        if (item.versaoProduto().longValueExact() != produto.getVersao()) {
            throw new RegistroVendaException(HttpStatus.CONFLICT, "CATALOGO_ALTERADO", campo + "versaoProduto",
                    "O catálogo mudou. Atualize os produtos e revise a venda antes de confirmar.");
        }
    }

    private record CriacaoAuditada(Ocorrencia ocorrencia, OrigemVenda origem, FormaPagamento formaPagamentoInformada,
                                  VendaRegistradaResponse resultado) { }
}
