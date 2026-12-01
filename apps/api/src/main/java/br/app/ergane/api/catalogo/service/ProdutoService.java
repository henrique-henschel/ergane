package br.app.ergane.api.catalogo.service;

import br.app.ergane.api.catalogo.dto.ConsultaProdutosFiltro;
import br.app.ergane.api.catalogo.dto.EditarProdutoRequest;
import br.app.ergane.api.catalogo.dto.ProdutoRequest;
import br.app.ergane.api.catalogo.dto.ProdutoResponse;
import br.app.ergane.api.catalogo.dto.ProdutosPaginaResponse;
import br.app.ergane.api.catalogo.model.AcompanhamentoQuantidade;
import br.app.ergane.api.catalogo.model.MovimentoEstoque;
import br.app.ergane.api.catalogo.model.Produto;
import br.app.ergane.api.catalogo.model.SituacaoQuantidade;
import br.app.ergane.api.catalogo.repository.AcompanhamentoQuantidadeRepository;
import br.app.ergane.api.catalogo.repository.ProdutoRepository;
import br.app.ergane.api.compartilhado.exception.CampoEmConflitoException;
import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.consistencia.model.TipoOperacao;
import br.app.ergane.api.consistencia.model.TipoEntidadeAuditada;
import br.app.ergane.api.consistencia.service.AlteracaoAuditadaService;
import br.app.ergane.api.consistencia.service.OperacaoIdempotenteService;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ProdutoService {

    private static final String VERSAO_DESATUALIZADA =
            "Erro! Este produto foi alterado em outro lugar. Atualize e tente de novo.";

    private final ProdutoRepository produtoRepository;
    private final AcompanhamentoQuantidadeRepository acompanhamentoRepository;
    private final CategoriaService categoriaService;
    private final OperacaoIdempotenteService operacoes;
    private final ContextoConta contextoConta;
    private final AlteracaoAuditadaService auditoria;
    private final EntityManager entityManager;

    public ProdutoService(ProdutoRepository produtoRepository,
                          AcompanhamentoQuantidadeRepository acompanhamentoRepository,
                          CategoriaService categoriaService,
                          OperacaoIdempotenteService operacoes, ContextoConta contextoConta,
                          AlteracaoAuditadaService auditoria, EntityManager entityManager) {
        this.produtoRepository = produtoRepository;
        this.acompanhamentoRepository = acompanhamentoRepository;
        this.categoriaService = categoriaService;
        this.operacoes = operacoes;
        this.contextoConta = contextoConta;
        this.auditoria = auditoria;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public Produto buscar(UUID id) {
        return produtoRepository.findByContaIdAndId(contextoConta.getContaId(), id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Erro! Produto não encontrado."));
    }

    /** UC06: novas seleções (ex.: encomenda) só aceitam produto ativo da conta. */
    @Transactional(readOnly = true)
    public Produto buscarAtivo(UUID id) {
        Produto produto = buscar(id);
        if (produto.getArquivadoEm() != null) {
            throw new RegraNegocioException("Erro! Produto arquivado não pode ser usado em novas operações.");
        }
        return produto;
    }

    /** Mantém os produtos estáveis até o fim da transação que registra a venda. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Map<UUID, Produto> buscarParaVenda(Set<UUID> ids) {
        return produtoRepository.buscarParaVenda(contextoConta.getContaId(), ids).stream()
                .collect(Collectors.toMap(Produto::getId, produto -> produto));
    }

    /**
     * Subtrai as quantidades vendidas do saldo de referência de cada produto.
     * Só afeta produtos com acompanhamento habilitado e saldo conhecido.
     * Deve ser chamado dentro da mesma transação que registra a venda.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void baixarEstoque(Map<UUID, BigDecimal> quantidadesPorProduto) {
        if (quantidadesPorProduto.isEmpty()) {
            return;
        }
        UUID contaId = contextoConta.getContaId();
        LocalDate hoje = LocalDate.now();
        List<AcompanhamentoQuantidade> acompanhamentos = acompanhamentoRepository
                .findAllByContaIdAndProdutoIdIn(contaId, quantidadesPorProduto.keySet());
        for (AcompanhamentoQuantidade acompanhamento : acompanhamentos) {
            BigDecimal quantidade = quantidadesPorProduto.get(acompanhamento.getProdutoId());
            if (quantidade != null) {
                acompanhamento.subtrairDoSaldo(quantidade, hoje);
            }
        }
        acompanhamentoRepository.flush();
    }

    /** UC04: detalhe do produto com a situação da quantidade; arquivados também são consultáveis. */
    @Transactional(readOnly = true)
    public ProdutoResponse detalhar(UUID id) {
        Produto produto = buscar(id);
        AcompanhamentoQuantidade acompanhamento = acompanhamentoRepository
                .findByContaIdAndProdutoId(produto.getContaId(), produto.getId())
                .orElse(null);
        return ProdutoResponse.de(produto, acompanhamento);
    }

    /** Ativa o acompanhamento de quantidade (se ainda não existir) e atualiza o saldo do produto. */
    @Transactional
    public ProdutoResponse ajustarQuantidade(UUID id, BigDecimal saldo) {
        Produto produto = buscar(id);
        UUID contaId = contextoConta.getContaId();
        LocalDate hoje = LocalDate.now();
        AcompanhamentoQuantidade acompanhamento = acompanhamentoRepository
                .findByContaIdAndProdutoId(contaId, produto.getId())
                .map(existente -> {
                    existente.atualizarSaldo(saldo, hoje);
                    return existente;
                })
                .orElseGet(() -> new AcompanhamentoQuantidade(
                        contaId, produto.getId(), true, saldo, hoje, null, null));
        acompanhamentoRepository.saveAndFlush(acompanhamento);
        return ProdutoResponse.de(produto, acompanhamento);
    }

    /** Movimento assinado idempotente. O comando é somado ao saldo atual do servidor, nunca substituído pelo cache. */
    @Transactional
    public ProdutoResponse movimentarEstoque(UUID id, BigDecimal delta, String chave, UUID autorId) {
        if (delta == null || delta.signum() == 0 || delta.scale() > 3 || delta.precision() > 12) {
            throw new RegraNegocioException("Informe um movimento diferente de zero com até três casas decimais.");
        }
        var comando = new br.app.ergane.api.catalogo.dto.MovimentoEstoqueRequest(delta);
        return operacoes.executar(TipoOperacao.MOVIMENTAR_ESTOQUE, chave, Map.of("produtoId", id, "comando", comando),
                ProdutoResponse.class, () -> aplicarMovimentoEstoque(id, delta, chave, autorId), ProdutoResponse::id);
    }

    private ProdutoResponse aplicarMovimentoEstoque(UUID id, BigDecimal delta, String chave, UUID autorId) {
        Produto produto = buscarAtivo(id);
        AcompanhamentoQuantidade estoque = acompanhamentoRepository.findByContaIdAndProdutoId(
                contextoConta.getContaId(), id).orElseThrow(() -> new RegraNegocioException(
                "Configure e sincronize o saldo inicial do estoque antes de movimentá-lo."));
        Long versaoAnterior = estoque.getVersao();
        BigDecimal saldoAnterior;
        try {
            saldoAnterior = estoque.movimentar(delta, LocalDate.now());
        } catch (IllegalStateException erro) {
            throw new RegraNegocioException("O saldo do estoque é desconhecido. Atualize-o quando estiver online.");
        }
        acompanhamentoRepository.saveAndFlush(estoque);
        BigDecimal saldoNovo = estoque.getSaldoReferencia();
        entityManager.persist(new MovimentoEstoque(contextoConta.getContaId(), id, autorId, chave,
                delta, saldoAnterior, saldoNovo));
        auditoria.registrarAlteracao(TipoEntidadeAuditada.ACOMPANHAMENTO_QUANTIDADE, estoque.getId(),
                versaoAnterior, estoque.getVersao(), Map.of("saldo", saldoAnterior),
                Map.of("saldo", saldoNovo, "delta", delta), autorId, "Movimentação de estoque offline/sincronizada");
        return ProdutoResponse.de(produto, estoque);
    }

    /** UC04: lista os produtos ativos da conta com filtros combináveis e ordem estável. */
    @Transactional(readOnly = true)
    public ProdutosPaginaResponse listar(ConsultaProdutosFiltro filtro) {
        UUID contaId = contextoConta.getContaId();
        PageRequest pagina = PageRequest.of(filtro.paginaEfetiva(), filtro.tamanhoEfetivo());
        Page<Produto> resultado = produtoRepository.findAll(filtrar(contaId, filtro), pagina);

        List<UUID> ids = resultado.getContent().stream().map(Produto::getId).toList();
        Map<UUID, AcompanhamentoQuantidade> acompanhamentos = ids.isEmpty() ? Map.of()
                : acompanhamentoRepository.findAllByContaIdAndProdutoIdIn(contaId, ids).stream()
                        .collect(Collectors.toMap(AcompanhamentoQuantidade::getProdutoId, a -> a));

        List<ProdutoResponse> registros = resultado.getContent().stream()
                .map(produto -> ProdutoResponse.de(produto, acompanhamentos.get(produto.getId())))
                .toList();
        return new ProdutosPaginaResponse(registros, resultado.getNumber(), resultado.getSize(),
                resultado.getTotalElements(), resultado.getTotalPages());
    }

    private static Specification<Produto> filtrar(UUID contaId, ConsultaProdutosFiltro filtro) {
        return (produto, query, cb) -> {
            List<Predicate> condicoes = new ArrayList<>();
            condicoes.add(cb.equal(produto.get("contaId"), contaId));
            // Arquivados não aparecem como selecionáveis (UC04/UC06)
            condicoes.add(cb.isNull(produto.get("arquivadoEm")));

            if (filtro.nome() != null) {
                String termo = "%" + escaparLike(filtro.nome().toLowerCase()) + "%";
                condicoes.add(cb.like(cb.lower(produto.<String>get("nome")), termo, '\\'));
            }
            if (filtro.somenteSemCategoria()) {
                condicoes.add(cb.isNull(produto.get("categoriaId")));
            } else if (filtro.categoriaId() != null) {
                condicoes.add(cb.equal(produto.get("categoriaId"), filtro.categoriaId()));
            }
            SituacaoQuantidade situacao = filtro.situacaoEfetiva();
            if (situacao != null) {
                condicoes.add(filtrarSituacao(situacao, produto, query, cb));
            }

            // A consulta de contagem da paginação não aceita ORDER BY
            if (query.getResultType() != Long.class && query.getResultType() != long.class) {
                query.orderBy(ordenar(filtro.decrescente(), produto, cb));
            }
            return cb.and(condicoes.toArray(Predicate[]::new));
        };
    }

    // Mesmas regras de SituacaoQuantidade.de: acompanhamento habilitado e saldo nulo, <= 0 ou > 0
    private static Predicate filtrarSituacao(SituacaoQuantidade situacao, Root<Produto> produto,
                                             CriteriaQuery<?> query, CriteriaBuilder cb) {
        Subquery<UUID> sub = query.subquery(UUID.class);
        Root<AcompanhamentoQuantidade> acompanhamento = sub.from(AcompanhamentoQuantidade.class);
        List<Predicate> condicoes = new ArrayList<>(List.of(
                cb.equal(acompanhamento.get("produtoId"), produto.get("id")),
                cb.equal(acompanhamento.get("contaId"), produto.get("contaId")),
                cb.isTrue(acompanhamento.<Boolean>get("habilitado"))));
        Path<BigDecimal> saldo = acompanhamento.get("saldoReferencia");
        switch (situacao) {
            case SALDO_DESCONHECIDO -> condicoes.add(cb.isNull(saldo));
            case SEM_SALDO -> condicoes.add(cb.le(saldo, BigDecimal.ZERO));
            case COM_SALDO -> condicoes.add(cb.gt(saldo, BigDecimal.ZERO));
            case SEM_ACOMPANHAMENTO -> { }
        }
        sub.select(acompanhamento.get("produtoId")).where(condicoes.toArray(Predicate[]::new));
        return situacao == SituacaoQuantidade.SEM_ACOMPANHAMENTO ? cb.not(cb.exists(sub)) : cb.exists(sub);
    }

    // Ordem estável: nome (sem diferenciar maiúsculas), diferenciador e id como desempate
    private static List<Order> ordenar(boolean decrescente, Root<Produto> produto, CriteriaBuilder cb) {
        Expression<String> nome = cb.lower(produto.<String>get("nome"));
        Expression<String> diferenciador = cb.lower(cb.coalesce(produto.<String>get("diferenciador"), ""));
        if (decrescente) {
            return List.of(cb.desc(nome), cb.desc(diferenciador), cb.desc(produto.get("id")));
        }
        return List.of(cb.asc(nome), cb.asc(diferenciador), cb.asc(produto.get("id")));
    }

    private static String escaparLike(String termo) {
        return termo.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    /** UC03: repetir a mesma chave com o mesmo conteúdo devolve o produto já criado (RT03). */
    @Transactional
    public Produto cadastrar(ProdutoRequest dados, String chaveOperacao, UUID autorId) {
        String hash = operacoes.calcularHash(dados);
        Optional<UUID> anterior = operacoes.resultadoAnterior(TipoOperacao.CADASTRAR_PRODUTO, chaveOperacao, hash);
        if (anterior.isPresent()) {
            return buscar(anterior.get());
        }

        UUID contaId = contextoConta.getContaId();
        String nome = dados.nome().trim();
        String diferenciador = textoOpcional(dados.diferenciador());

        if (dados.categoriaId() != null) {
            categoriaService.buscar(dados.categoriaId());
        }
        validarNomeDisponivel(contaId, nome, diferenciador);

        Produto produto = produtoRepository.save(new Produto(contaId, dados.categoriaId(), dados.corCard(), nome, diferenciador,
                textoOpcional(dados.descricao()), dados.precoVenda(), dados.custoUnitario(), dados.validade(),
                autorId));
        operacoes.registrarConclusao(TipoOperacao.CADASTRAR_PRODUTO, chaveOperacao, hash, produto.getId());
        return produto;
    }

    /**
     * UC05: substitui o cadastro conferindo a versão lida (CA3); vendas anteriores não mudam (CA1/CA2).
     * Quantidade não é editada aqui (UC08/D03).
     */
    @Transactional
    public ProdutoResponse editar(UUID id, EditarProdutoRequest dados) {
        // Arquivado também é editável (ex.: trocar a categoria para poder excluí-la, UC07)
        Produto produto = buscar(id);
        if (!Objects.equals(produto.getVersao(), dados.versao())) {
            throw new RegraNegocioException(VERSAO_DESATUALIZADA);
        }

        String nome = dados.nome().trim();
        String diferenciador = textoOpcional(dados.diferenciador());

        if (dados.categoriaId() != null) {
            categoriaService.buscar(dados.categoriaId());
        }
        // Como no índice único, só produto ativo disputa nome e diferenciador
        boolean ativo = produto.getArquivadoEm() == null;
        if (ativo && produtoRepository.existeOutroAtivoComNomeEDiferenciador(produto.getContaId(), nome,
                diferenciador == null ? "" : diferenciador, id)) {
            throw nomeIndisponivel(diferenciador);
        }

        produto.editar(dados.categoriaId(), dados.corCard(), nome, diferenciador, textoOpcional(dados.descricao()),
                dados.precoVenda(), dados.custoUnitario(), dados.validade());
        // Grava já para a resposta trazer a nova versão; corrida simultânea cai no lock otimista (409)
        produtoRepository.flush();
        return detalhar(id);
    }

    /**
     * UC06: retira o produto de novas seleções; vendas e encomendas conservam seus vínculos.
     * Repetir (mesma chave ou produto já arquivado) devolve o estado atual sem novo efeito (CA3).
     */
    @Transactional
    public ProdutoResponse arquivar(UUID id, Long versao, String chaveOperacao) {
        String hash = operacoes.calcularHash(new ConteudoArquivamento(id, versao));
        if (operacoes.resultadoAnterior(TipoOperacao.ARQUIVAR_PRODUTO, chaveOperacao, hash).isPresent()) {
            return detalhar(id);
        }

        Produto produto = buscar(id);
        if (produto.getArquivadoEm() == null) {
            if (!Objects.equals(produto.getVersao(), versao)) {
                throw new RegraNegocioException(VERSAO_DESATUALIZADA);
            }
            produto.arquivar();
            produtoRepository.flush();
        }
        operacoes.registrarConclusao(TipoOperacao.ARQUIVAR_PRODUTO, chaveOperacao, hash, id);
        return detalhar(id);
    }

    // Record (não Map) para o JSON do hash ter ordem estável entre reinícios
    record ConteudoArquivamento(UUID produtoId, Long versao) {
    }

    // UC03 CA2: nomes iguais só convivem com diferenciadores distintos
    private void validarNomeDisponivel(UUID contaId, String nome, String diferenciador) {
        if (produtoRepository.existeAtivoComNomeEDiferenciador(contaId, nome,
                diferenciador == null ? "" : diferenciador)) {
            throw nomeIndisponivel(diferenciador);
        }
    }

    private static CampoEmConflitoException nomeIndisponivel(String diferenciador) {
        String mensagem = diferenciador == null
                ? "Erro! Já existe um produto com este nome. Informe um diferenciador (ex.: tamanho, sabor)."
                : "Erro! Já existe um produto com este nome e diferenciador.";
        return new CampoEmConflitoException("diferenciador", mensagem);
    }

    private static String textoOpcional(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }

}
