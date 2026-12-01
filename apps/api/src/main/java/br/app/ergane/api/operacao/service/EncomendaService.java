package br.app.ergane.api.operacao.service;

import br.app.ergane.api.catalogo.service.ProdutoService;
import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.model.FormaPagamento;
import br.app.ergane.api.compartilhado.model.Ocorrencia;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.consistencia.model.TipoEntidadeAuditada;
import br.app.ergane.api.consistencia.model.TipoOperacao;
import br.app.ergane.api.consistencia.service.AlteracaoAuditadaService;
import br.app.ergane.api.consistencia.service.OperacaoIdempotenteService;
import br.app.ergane.api.operacao.dto.AlterarSituacaoEncomendaRequest;
import br.app.ergane.api.operacao.dto.CadastrarEncomendaRequest;
import br.app.ergane.api.operacao.dto.CancelarEncomendaRequest;
import br.app.ergane.api.operacao.dto.ConcluirEncomendaRequest;
import br.app.ergane.api.operacao.dto.ConsultaEncomendasFiltro;
import br.app.ergane.api.operacao.dto.ConsultaEncomendasResponse;
import br.app.ergane.api.operacao.dto.EditarEncomendaRequest;
import br.app.ergane.api.operacao.dto.EncomendaDetalheResponse;
import br.app.ergane.api.operacao.dto.ItemEncomendaRequest;
import br.app.ergane.api.operacao.model.Encomenda;
import br.app.ergane.api.operacao.model.ItemEncomenda;
import br.app.ergane.api.operacao.model.SituacaoEncomenda;
import br.app.ergane.api.operacao.repository.ConsultaEncomendasRepository;
import br.app.ergane.api.operacao.repository.EncomendaRepository;
import br.app.ergane.api.vendas.registro.dto.VendaRegistradaResponse;
import br.app.ergane.api.vendas.registro.service.RegistrarVendaService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

@Service
public class EncomendaService {

    private static final String VERSAO_DESATUALIZADA =
            "Erro! Esta encomenda foi alterada em outro lugar. Atualize e tente de novo.";

    private final EncomendaRepository encomendaRepository;
    private final ContextoConta contextoConta;
    private final ProdutoService produtoService;
    private final ConsultaEncomendasRepository consultaRepository;
    private final OperacaoIdempotenteService operacoes;
    private final AlteracaoAuditadaService auditoria;
    private final RegistrarVendaService registrarVendaService;

    public EncomendaService(EncomendaRepository encomendaRepository, ContextoConta contextoConta,
                            ProdutoService produtoService) {
        this(encomendaRepository, contextoConta, produtoService, null, null, null, null);
    }

    @Autowired
    public EncomendaService(EncomendaRepository encomendaRepository,
                            ContextoConta contextoConta,
                            ProdutoService produtoService,
                            ConsultaEncomendasRepository consultaRepository,
                            OperacaoIdempotenteService operacoes,
                            AlteracaoAuditadaService auditoria,
                            RegistrarVendaService registrarVendaService) {
        this.encomendaRepository = encomendaRepository;
        this.contextoConta = contextoConta;
        this.produtoService = produtoService;
        this.consultaRepository = consultaRepository;
        this.operacoes = operacoes;
        this.auditoria = auditoria;
        this.registrarVendaService = registrarVendaService;
    }

    @Transactional(readOnly = true)
    public List<Encomenda> listar() {
        return encomendaRepository.findAllByContaIdOrderByEntregaPrevistaAscCriadaEmDesc(contextoConta.getContaId());
    }

    @Transactional(readOnly = true)
    public Encomenda buscar(UUID id) {
        return encomendaRepository.findByContaIdAndId(contextoConta.getContaId(), id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Erro! Encomenda não encontrada."));
    }

    private Encomenda buscarParaAtualizacao(UUID id) {
        UUID contaId = contextoConta.getContaId();
        return encomendaRepository.buscarParaAtualizacao(contaId, id)
                .or(() -> encomendaRepository.findByContaIdAndId(contaId, id))
                .orElseThrow(() -> new RecursoNaoEncontradoException("Erro! Encomenda não encontrada."));
    }

    /** UC15: consulta paginada de encomendas com filtros combináveis e dados financeiros separados. */
    @Transactional(readOnly = true)
    public ConsultaEncomendasResponse consultar(ConsultaEncomendasFiltro filtro) {
        ConsultaEncomendasFiltro filtroEfetivo = filtro != null
                ? filtro
                : new ConsultaEncomendasFiltro(null, null, null, null, null, null, null, null);
        var pagina = consultaRepository.consultar(contextoConta.getContaId(), filtroEfetivo);
        return new ConsultaEncomendasResponse(
                pagina.registros(),
                pagina.pagina(),
                pagina.tamanho(),
                pagina.totalRegistros(),
                pagina.totalPaginas()
        );
    }

    /** UC15: detalha uma encomenda com itens, histórico operacional e situação financeira separada. */
    @Transactional(readOnly = true)
    public EncomendaDetalheResponse detalhar(UUID id) {
        return consultaRepository.buscarDetalhe(contextoConta.getContaId(), id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Erro! Encomenda não encontrada."));
    }

    /** UC14: cadastra encomenda (suporta Idempotency-Key e operacaoId). */
    @Transactional
    public Encomenda cadastrar(CadastrarEncomendaRequest request, UUID autorId) {
        return cadastrar(request, null, autorId);
    }

    @Transactional
    public Encomenda cadastrar(CadastrarEncomendaRequest request, String chaveOperacao, UUID autorId) {
        String chave = normalizarChave(chaveOperacao, request.operacaoId());
        if (chave != null && operacoes != null) {
            String hash = operacoes.calcularHash(request);
            Optional<UUID> anterior = operacoes.resultadoAnterior(TipoOperacao.CADASTRAR_ENCOMENDA, chave, hash);
            if (anterior.isPresent()) {
                return buscar(anterior.get());
            }
            Encomenda criada = persistirCadastro(request, autorId);
            operacoes.registrarConclusao(TipoOperacao.CADASTRAR_ENCOMENDA, chave, hash, criada.getId());
            return criada;
        }
        return persistirCadastro(request, autorId);
    }

    private Encomenda persistirCadastro(CadastrarEncomendaRequest request, UUID autorId) {
        validarConteudoETotal(request.descricao(), request.itens(), request.totalCombinado());

        // CA3: idempotência por operacaoId (compatibilidade com PR #37)
        if (request.operacaoId() != null) {
            var existente = encomendaRepository.findById(request.operacaoId());
            if (existente.isPresent()) {
                Encomenda enc = existente.get();
                if (!enc.getContaId().equals(contextoConta.getContaId())) {
                    throw new RecursoNaoEncontradoException("Erro! Encomenda não encontrada.");
                }
                return enc;
            }
        }

        List<ItemEncomenda> itens = construirItens(request.itens());
        BigDecimal totalNormalizado = request.totalCombinado().setScale(2, RoundingMode.UNNECESSARY);

        Encomenda encomenda = new Encomenda(
                contextoConta.getContaId(),
                autorId,
                request.referenciaPedido().trim(),
                textoOpcional(request.contatoOpcional()),
                textoOpcional(request.descricao()),
                totalNormalizado,
                request.entregaPrevista(),
                SituacaoEncomenda.ABERTA,
                itens
        );

        Encomenda salva = encomendaRepository.save(encomenda);
        if (auditoria != null && salva.getId() != null && salva.getVersao() != null) {
            auditoria.registrarCriacao(TipoEntidadeAuditada.ENCOMENDA, salva.getId(), salva.getVersao(),
                    autorId, SnapshotAuditoriaEncomenda.de(salva));
        }
        return salva;
    }

    /**
     * UC16: edita os dados combinados da encomenda preservando histórico e recebimentos já declarados.
     */
    @Transactional
    public EncomendaDetalheResponse editar(UUID id, EditarEncomendaRequest request, String chaveOperacao, UUID autorId) {
        String chave = textoOpcional(chaveOperacao);
        if (chave != null && operacoes != null) {
            String hash = operacoes.calcularHash(new ConteudoEdicao(id, request));
            Optional<UUID> anterior = operacoes.resultadoAnterior(TipoOperacao.EDITAR_ENCOMENDA, chave, hash);
            if (anterior.isPresent()) {
                return detalhar(anterior.get());
            }
            EncomendaDetalheResponse resposta = executarEdicao(id, request, autorId);
            operacoes.registrarConclusao(TipoOperacao.EDITAR_ENCOMENDA, chave, hash, id);
            return resposta;
        }
        return executarEdicao(id, request, autorId);
    }

    private EncomendaDetalheResponse executarEdicao(UUID id, EditarEncomendaRequest request, UUID autorId) {
        Encomenda encomenda = buscarParaAtualizacao(id);
        validarVersao(encomenda, request.versao());

        if (encomenda.getSituacao() == SituacaoEncomenda.CANCELADA) {
            throw new RegraNegocioException("Erro! Não é possível editar uma encomenda cancelada.");
        }
        if (encomenda.getSituacao() == SituacaoEncomenda.ENTREGUE || encomenda.getVendaGeradaId() != null) {
            throw new RegraNegocioException(
                    "Erro! Encomenda já concluída e vinculada a uma venda não pode ser editada diretamente.");
        }

        validarConteudoETotal(request.descricao(), request.itens(), request.totalCombinado());
        BigDecimal totalNormalizado = request.totalCombinado().setScale(2, RoundingMode.UNNECESSARY);

        if (consultaRepository != null) {
            BigDecimal recebidoLiquido = consultaRepository.totalRecebidoLiquido(
                    encomenda.getContaId(), encomenda.getId(), encomenda.getVendaGeradaId());
            if (recebidoLiquido != null && totalNormalizado.compareTo(recebidoLiquido) < 0) {
                throw new RegraNegocioException(
                        "Erro! O total combinado não pode ser menor que o valor líquido já recebido na encomenda.");
            }
        }

        SnapshotAuditoriaEncomenda antes = SnapshotAuditoriaEncomenda.de(encomenda);
        Long versaoAnterior = encomenda.getVersao();

        List<ItemEncomenda> novosItens = construirItens(request.itens());
        if (consultaRepository != null) {
            consultaRepository.removerItensDaEncomenda(encomenda.getId());
        }
        encomenda.editar(
                request.referenciaPedido().trim(),
                textoOpcional(request.contatoOpcional()),
                textoOpcional(request.descricao()),
                totalNormalizado,
                request.entregaPrevista(),
                novosItens
        );
        encomendaRepository.saveAndFlush(encomenda);

        if (consultaRepository != null) {
            consultaRepository.atualizarOuVincularObrigacaoNaEdicao(
                    encomenda.getContaId(), encomenda.getId(), totalNormalizado);
        }
        if (auditoria != null) {
            long versaoNova = encomenda.getVersao() != null ? encomenda.getVersao() : (versaoAnterior + 1);
            auditoria.registrarAlteracao(TipoEntidadeAuditada.ENCOMENDA, encomenda.getId(),
                    versaoAnterior, versaoNova, antes, SnapshotAuditoriaEncomenda.de(encomenda), autorId, null);
        }

        return detalharOuConstruir(encomenda);
    }

    /**
     * UC17: atualiza o andamento operacional da encomenda segundo as transições sequenciais aprovadas (D04):
     * ABERTA -> EM_PREPARACAO -> PRONTA.
     */
    @Transactional
    public EncomendaDetalheResponse atualizarSituacao(UUID id, AlterarSituacaoEncomendaRequest request,
                                                      String chaveOperacao, UUID autorId) {
        String chave = textoOpcional(chaveOperacao);
        if (chave != null && operacoes != null) {
            String hash = operacoes.calcularHash(new ConteudoSituacao(id, request.situacaoDestino(), request.versao()));
            Optional<UUID> anterior = operacoes.resultadoAnterior(TipoOperacao.ALTERAR_SITUACAO_ENCOMENDA, chave, hash);
            if (anterior.isPresent()) {
                return detalhar(anterior.get());
            }
            EncomendaDetalheResponse resposta = executarAtualizacaoSituacao(id, request, autorId);
            operacoes.registrarConclusao(TipoOperacao.ALTERAR_SITUACAO_ENCOMENDA, chave, hash, id);
            return resposta;
        }
        return executarAtualizacaoSituacao(id, request, autorId);
    }

    private EncomendaDetalheResponse executarAtualizacaoSituacao(UUID id, AlterarSituacaoEncomendaRequest request,
                                                                 UUID autorId) {
        Encomenda encomenda = buscarParaAtualizacao(id);
        SituacaoEncomenda destino = SituacaoEncomenda.valueOf(request.situacaoDestino());

        if (destino == SituacaoEncomenda.ENTREGUE) {
            throw new RegraNegocioException(
                    "Erro! Para concluir a encomenda e vincular a venda correspondente, utilize a operação de conclusão.");
        }
        if (destino == SituacaoEncomenda.CANCELADA) {
            throw new RegraNegocioException(
                    "Erro! Para cancelar a encomenda, utilize a operação específica de cancelamento.");
        }

        if (encomenda.getSituacao() == SituacaoEncomenda.CANCELADA) {
            throw new RegraNegocioException("Erro! Não é possível alterar o andamento de uma encomenda cancelada.");
        }
        if (encomenda.getSituacao() == SituacaoEncomenda.ENTREGUE) {
            throw new RegraNegocioException("Erro! Não é possível alterar o andamento de uma encomenda já entregue.");
        }

        if (encomenda.getSituacao() == destino) {
            validarVersao(encomenda, request.versao());
            return detalharOuConstruir(encomenda);
        }

        if (!transicaoAndamentoPermitida(encomenda.getSituacao(), destino)) {
            throw new RegraNegocioException(
                    "Erro! Transição de situação não permitida de " + encomenda.getSituacao() + " para " + destino + ".");
        }

        validarVersao(encomenda, request.versao());
        SnapshotAuditoriaEncomenda antes = SnapshotAuditoriaEncomenda.de(encomenda);
        Long versaoAnterior = encomenda.getVersao();

        encomenda.alterarSituacao(destino);
        encomendaRepository.saveAndFlush(encomenda);

        if (auditoria != null) {
            long versaoNova = encomenda.getVersao() != null ? encomenda.getVersao() : (versaoAnterior + 1);
            auditoria.registrarAlteracao(TipoEntidadeAuditada.ENCOMENDA, encomenda.getId(),
                    versaoAnterior, versaoNova, antes, SnapshotAuditoriaEncomenda.de(encomenda), autorId, null);
        }

        return detalharOuConstruir(encomenda);
    }

    private static boolean transicaoAndamentoPermitida(SituacaoEncomenda atual, SituacaoEncomenda destino) {
        return switch (atual) {
            case ABERTA -> destino == SituacaoEncomenda.EM_PREPARACAO;
            case EM_PREPARACAO -> destino == SituacaoEncomenda.PRONTA;
            case PRONTA, ENTREGUE, CANCELADA -> false;
        };
    }

    /**
     * UC19: cancela a encomenda preservando histórico e sinais já declarados, sem criar devolução fictícia.
     */
    @Transactional
    public EncomendaDetalheResponse cancelar(UUID id, CancelarEncomendaRequest request,
                                             String chaveOperacao, UUID autorId) {
        if (!request.isConfirmadoEfetivo()) {
            throw new RegraNegocioException("Erro! O cancelamento da encomenda exige confirmação explícita.");
        }

        String chave = textoOpcional(chaveOperacao);
        String motivoLimpo = textoOpcional(request.motivo());
        if (chave != null && operacoes != null) {
            String hash = operacoes.calcularHash(new ConteudoCancelamento(id, request.versao(), motivoLimpo));
            Optional<UUID> anterior = operacoes.resultadoAnterior(TipoOperacao.CANCELAR_ENCOMENDA, chave, hash);
            if (anterior.isPresent()) {
                return detalhar(anterior.get());
            }
            EncomendaDetalheResponse resposta = executarCancelamento(id, request.versao(), motivoLimpo, autorId);
            operacoes.registrarConclusao(TipoOperacao.CANCELAR_ENCOMENDA, chave, hash, id);
            return resposta;
        }
        return executarCancelamento(id, request.versao(), motivoLimpo, autorId);
    }

    private EncomendaDetalheResponse executarCancelamento(UUID id, Long versao, String motivoLimpo, UUID autorId) {
        Encomenda encomenda = buscarParaAtualizacao(id);

        if (encomenda.getSituacao() == SituacaoEncomenda.CANCELADA) {
            return detalharOuConstruir(encomenda);
        }
        if (encomenda.getSituacao() == SituacaoEncomenda.ENTREGUE || encomenda.getVendaGeradaId() != null) {
            throw new RegraNegocioException(
                    "Erro! Não é possível cancelar uma encomenda já concluída e convertida em venda.");
        }

        validarVersao(encomenda, versao);
        SnapshotAuditoriaEncomenda antes = SnapshotAuditoriaEncomenda.de(encomenda);
        Long versaoAnterior = encomenda.getVersao();

        encomenda.cancelar();
        encomendaRepository.saveAndFlush(encomenda);

        if (auditoria != null) {
            long versaoNova = encomenda.getVersao() != null ? encomenda.getVersao() : (versaoAnterior + 1);
            auditoria.registrarAlteracao(TipoEntidadeAuditada.ENCOMENDA, encomenda.getId(),
                    versaoAnterior, versaoNova, antes, SnapshotAuditoriaEncomenda.de(encomenda), autorId, motivoLimpo);
        }

        return detalharOuConstruir(encomenda);
    }

    /**
     * UC18: conclui a encomenda e vincula uma única venda correspondente através do {@link RegistrarVendaService},
     * compartilhando a mesma obrigação financeira e garantindo atomicidade transacional.
     */
    @Transactional
    public EncomendaDetalheResponse concluir(UUID id, ConcluirEncomendaRequest request,
                                             String chaveOperacao, UUID autorId) {
        String chave = textoOpcional(chaveOperacao);
        if (chave != null && operacoes != null) {
            String hash = operacoes.calcularHash(new ConteudoConclusao(
                    id, request.versao(), request.ocorrencia(), request.formaPagamentoInformada()));
            Optional<UUID> anterior = operacoes.resultadoAnterior(TipoOperacao.CONCLUIR_ENCOMENDA, chave, hash);
            if (anterior.isPresent()) {
                return detalhar(anterior.get());
            }
            EncomendaDetalheResponse resposta = executarConclusao(id, request, autorId);
            operacoes.registrarConclusao(TipoOperacao.CONCLUIR_ENCOMENDA, chave, hash, id);
            return resposta;
        }
        return executarConclusao(id, request, autorId);
    }

    private EncomendaDetalheResponse executarConclusao(UUID id, ConcluirEncomendaRequest request, UUID autorId) {
        // Lock pessimista por linha da encomenda serializa requisições concorrentes de conclusão (mesmo com chaves distintas)
        Encomenda encomenda = buscarParaAtualizacao(id);

        if (encomenda.getSituacao() == SituacaoEncomenda.CANCELADA) {
            throw new RegraNegocioException("Erro! Não é possível concluir uma encomenda cancelada.");
        }

        // CA2: pedido já convertido devolve a venda existente sem duplicar venda nem baixar estoque novamente
        if (encomenda.getSituacao() == SituacaoEncomenda.ENTREGUE && encomenda.getVendaGeradaId() != null) {
            return detalharOuConstruir(encomenda);
        }

        validarVersao(encomenda, request.versao());
        SnapshotAuditoriaEncomenda antes = SnapshotAuditoriaEncomenda.de(encomenda);
        Long versaoAnterior = encomenda.getVersao();

        Ocorrencia ocorrencia = request.ocorrencia().paraOcorrencia();
        VendaRegistradaResponse vendaRegistrada = registrarVendaService.registrarDeEncomenda(
                encomenda.getId(),
                encomenda.getTotalCombinado(),
                encomenda.getItens(),
                ocorrencia,
                request.formaPagamentoInformada(),
                autorId
        );

        encomenda.concluir(vendaRegistrada.id());
        encomendaRepository.saveAndFlush(encomenda);

        if (consultaRepository != null) {
            consultaRepository.vincularObrigacaoFinanceiraNaConclusao(
                    encomenda.getContaId(), encomenda.getId(), vendaRegistrada.id(), encomenda.getTotalCombinado());
        }

        if (auditoria != null) {
            long versaoNova = encomenda.getVersao() != null ? encomenda.getVersao() : (versaoAnterior + 1);
            auditoria.registrarAlteracao(TipoEntidadeAuditada.ENCOMENDA, encomenda.getId(),
                    versaoAnterior, versaoNova, antes, SnapshotAuditoriaEncomenda.de(encomenda), autorId, null);
        }

        return detalharOuConstruir(encomenda);
    }

    private void validarConteudoETotal(String descricao, List<ItemEncomendaRequest> itens, BigDecimal totalCombinado) {
        boolean semDescricao = descricao == null || descricao.isBlank();
        boolean semItens = itens == null || itens.isEmpty();
        if (semDescricao && semItens) {
            throw new RegraNegocioException(
                    "Erro! É necessário informar uma descrição ou pelo menos um item para a encomenda.");
        }

        try {
            totalCombinado.setScale(2, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException e) {
            throw new RegraNegocioException("Erro! O total combinado deve ter no máximo 2 casas decimais.");
        }
    }

    private static void validarVersao(Encomenda encomenda, Long versaoInformada) {
        if (!Objects.equals(encomenda.getVersao(), versaoInformada)) {
            throw new RegraNegocioException(VERSAO_DESATUALIZADA);
        }
    }

    private List<ItemEncomenda> construirItens(List<ItemEncomendaRequest> itensRequest) {
        if (itensRequest == null || itensRequest.isEmpty()) {
            return List.of();
        }
        // RT01/UC06: item de catálogo só com produto desta conta e ativo; item só descritivo segue aceito
        itensRequest.stream()
                .map(ItemEncomendaRequest::produtoId)
                .filter(Objects::nonNull)
                .forEach(produtoService::buscarAtivo);

        return itensRequest.stream()
                .map(i -> {
                    if (i.quantidade() != null && i.quantidade().signum() <= 0) {
                        throw new RegraNegocioException("Erro! A quantidade do item deve ser maior que zero.");
                    }
                    return new ItemEncomenda(
                            i.produtoId(),
                            i.descricaoSnapshot().trim(),
                            i.quantidade(),
                            i.precoUnitario()
                    );
                })
                .toList();
    }

    private EncomendaDetalheResponse detalharOuConstruir(Encomenda encomenda) {
        if (consultaRepository != null && encomenda.getId() != null) {
            return detalhar(encomenda.getId());
        }
        boolean pendente = encomenda.getSituacao() == SituacaoEncomenda.ABERTA
                || encomenda.getSituacao() == SituacaoEncomenda.EM_PREPARACAO
                || encomenda.getSituacao() == SituacaoEncomenda.PRONTA;
        return new EncomendaDetalheResponse(
                encomenda.getId(),
                encomenda.getContaId(),
                encomenda.getAutorId(),
                encomenda.getReferenciaPedido(),
                encomenda.getContatoOpcional(),
                encomenda.getDescricao(),
                encomenda.getTotalCombinado(),
                encomenda.getEntregaPrevista(),
                encomenda.getSituacao().name(),
                pendente,
                encomenda.getVendaGeradaId(),
                encomenda.getVersao(),
                encomenda.getCriadaEm(),
                encomenda.getItens().stream().map(br.app.ergane.api.operacao.dto.ItemEncomendaResponse::de).toList(),
                ConsultaEncomendasRepository.proximasSituacoesDe(encomenda.getSituacao().name()),
                ConsultaEncomendasRepository.acoesDisponiveisDe(encomenda.getSituacao().name()),
                List.of(),
                new br.app.ergane.api.operacao.dto.ResumoFinanceiroEncomendaResponse(
                        null, encomenda.getTotalCombinado(), BigDecimal.ZERO.setScale(2),
                        BigDecimal.ZERO.setScale(2), encomenda.getTotalCombinado(), List.of(), List.of())
        );
    }

    private static String normalizarChave(String chaveHeader, UUID operacaoId) {
        String chave = textoOpcional(chaveHeader);
        if (chave != null) {
            return chave;
        }
        return operacaoId != null ? operacaoId.toString() : null;
    }

    private static String textoOpcional(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }

    record ConteudoEdicao(UUID encomendaId, EditarEncomendaRequest dados) {
    }

    record ConteudoSituacao(UUID encomendaId, String situacaoDestino, Long versao) {
    }

    record ConteudoCancelamento(UUID encomendaId, Long versao, String motivo) {
    }

    record ConteudoConclusao(UUID encomendaId, Long versao, ConcluirEncomendaRequest.OcorrenciaRequest ocorrencia,
                             FormaPagamento formaPagamentoInformada) {
    }

    record SnapshotAuditoriaEncomenda(
            String referenciaPedido,
            String contatoOpcional,
            String descricao,
            BigDecimal totalCombinado,
            LocalDate entregaPrevista,
            String situacao,
            UUID vendaGeradaId,
            int quantidadeItens
    ) {
        static SnapshotAuditoriaEncomenda de(Encomenda encomenda) {
            return new SnapshotAuditoriaEncomenda(
                    encomenda.getReferenciaPedido(),
                    encomenda.getContatoOpcional(),
                    encomenda.getDescricao(),
                    encomenda.getTotalCombinado(),
                    encomenda.getEntregaPrevista(),
                    encomenda.getSituacao().name(),
                    encomenda.getVendaGeradaId(),
                    encomenda.getItens().size()
            );
        }
    }

}
