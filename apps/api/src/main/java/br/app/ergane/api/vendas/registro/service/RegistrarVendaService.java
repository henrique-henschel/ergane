package br.app.ergane.api.vendas.registro.service;

import br.app.ergane.api.catalogo.model.Produto;
import br.app.ergane.api.catalogo.service.ProdutoService;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.model.FormaPagamento;
import br.app.ergane.api.compartilhado.model.Ocorrencia;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.consistencia.model.TipoEntidadeAuditada;
import br.app.ergane.api.consistencia.model.TipoOperacao;
import br.app.ergane.api.consistencia.service.AlteracaoAuditadaService;
import br.app.ergane.api.consistencia.service.OperacaoIdempotenteService;
import br.app.ergane.api.operacao.model.ItemEncomenda;
import br.app.ergane.api.operacao.model.ItemVenda;
import br.app.ergane.api.operacao.model.LocalizacaoVenda;
import br.app.ergane.api.operacao.model.OrigemVenda;
import br.app.ergane.api.operacao.model.SituacaoVenda;
import br.app.ergane.api.operacao.model.Venda;
import br.app.ergane.api.vendas.registro.dto.RegistrarVendaRequest;
import br.app.ergane.api.vendas.registro.dto.VendaRegistradaResponse;
import br.app.ergane.api.vendas.registro.exception.RegistroVendaException;
import br.app.ergane.api.vendas.registro.repository.VendaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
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

    /**
     * UC18: registra a venda originada da conclusão de uma encomenda dentro da mesma transação,
     * compartilhando a rotina de persistência, validação de limite monetário, baixa de estoque e auditoria.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public VendaRegistradaResponse registrarDeEncomenda(UUID encomendaId,
                                                        BigDecimal totalCombinado,
                                                        List<ItemEncomenda> itensEncomenda,
                                                        Ocorrencia ocorrencia,
                                                        FormaPagamento formaPagamentoInformada,
                                                        UUID autorId) {
        if (totalCombinado.compareTo(TOTAL_MAXIMO) > 0) {
            throw new RegraNegocioException("Erro! O total da venda excede o limite permitido.");
        }

        List<ItemEncomenda> itensCatalogo = itensEncomenda == null ? List.of() : itensEncomenda.stream()
                .filter(i -> i.getProdutoId() != null)
                .toList();

        List<ItemVenda> itensVenda = new ArrayList<>(itensCatalogo.size());
        Map<UUID, BigDecimal> quantidadesPorProduto = new HashMap<>();

        if (!itensCatalogo.isEmpty()) {
            Set<UUID> idsProdutos = itensCatalogo.stream()
                    .map(ItemEncomenda::getProdutoId)
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());
            Map<UUID, Produto> produtosPorId = produtos.buscarParaVenda(idsProdutos);
            for (ItemEncomenda itemEnc : itensCatalogo) {
                Produto produto = produtosPorId.get(itemEnc.getProdutoId());
                if (produto == null) {
                    produto = produtos.buscar(itemEnc.getProdutoId());
                }
                BigDecimal quantidade = itemEnc.getQuantidade() != null && itemEnc.getQuantidade().signum() > 0
                        ? itemEnc.getQuantidade()
                        : BigDecimal.ONE.setScale(3, RoundingMode.UNNECESSARY);
                BigDecimal precoUnitario = itemEnc.getPrecoUnitario() != null
                        ? itemEnc.getPrecoUnitario()
                        : produto.getPrecoVenda();
                itensVenda.add(new ItemVenda(
                        produto.getId(),
                        produto.getNome(),
                        produto.getDiferenciador(),
                        quantidade,
                        precoUnitario,
                        produto.getCustoUnitario()
                ));
                quantidadesPorProduto.merge(produto.getId(), quantidade, BigDecimal::add);
            }
        }

        return gravarVendaComEstoqueEAuditoria(
                autorId,
                ocorrencia,
                OrigemVenda.ENCOMENDA,
                totalCombinado,
                formaPagamentoInformada,
                encomendaId,
                itensVenda,
                null,
                quantidadesPorProduto
        );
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
        Map<UUID, BigDecimal> quantidadesPorProduto = new HashMap<>();
        for (int indice = 0; indice < dados.itens().size(); indice++) {
            RegistrarVendaRequest.Item item = dados.itens().get(indice);
            Produto produto = produtosPorId.get(item.produtoId());
            validarProduto(produto, item, indice);
            total = total.add(produto.getPrecoVenda().multiply(item.quantidade()));
            itens.add(new ItemVenda(produto.getId(), produto.getNome(), produto.getDiferenciador(),
                    item.quantidade(), produto.getPrecoVenda(), produto.getCustoUnitario()));
            quantidadesPorProduto.merge(item.produtoId(), item.quantidade(), BigDecimal::add);
        }
        if (total.compareTo(TOTAL_MAXIMO) > 0) {
            throw new RegistroVendaException(HttpStatus.BAD_REQUEST, "TOTAL_VENDA_EXCEDIDO", "itens",
                    "O total da venda excede o limite permitido.");
        }

        Ocorrencia ocorrencia = dados.ocorrencia().paraOcorrencia();
        return gravarVendaComEstoqueEAuditoria(
                autorId,
                ocorrencia,
                OrigemVenda.ATENDIMENTO,
                total,
                dados.formaPagamentoInformada(),
                null,
                itens,
                dados.localizacao() == null ? null : dados.localizacao().paraModelo(),
                quantidadesPorProduto
        );
    }

    private VendaRegistradaResponse gravarVendaComEstoqueEAuditoria(UUID autorId,
                                                                    Ocorrencia ocorrencia,
                                                                    OrigemVenda origem,
                                                                    BigDecimal total,
                                                                    FormaPagamento formaPagamentoInformada,
                                                                    UUID encomendaOrigemId,
                                                                    List<ItemVenda> itens,
                                                                    LocalizacaoVenda localizacao,
                                                                    Map<UUID, BigDecimal> quantidadesPorProduto) {
        Venda venda = vendas.saveAndFlush(new Venda(contextoConta.getContaId(), autorId, ocorrencia,
                SituacaoVenda.VALIDA, origem, total, formaPagamentoInformada, encomendaOrigemId, itens,
                localizacao));

        if (!quantidadesPorProduto.isEmpty()) {
            produtos.baixarEstoque(quantidadesPorProduto);
        }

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
