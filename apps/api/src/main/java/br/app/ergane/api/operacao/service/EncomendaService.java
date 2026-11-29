package br.app.ergane.api.operacao.service;

import br.app.ergane.api.catalogo.service.ProdutoService;
import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.operacao.dto.CadastrarEncomendaRequest;
import br.app.ergane.api.operacao.dto.ItemEncomendaRequest;
import br.app.ergane.api.operacao.model.Encomenda;
import br.app.ergane.api.operacao.model.ItemEncomenda;
import br.app.ergane.api.operacao.model.SituacaoEncomenda;
import br.app.ergane.api.operacao.repository.EncomendaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class EncomendaService {

    private final EncomendaRepository encomendaRepository;
    private final ContextoConta contextoConta;
    private final ProdutoService produtoService;

    public EncomendaService(EncomendaRepository encomendaRepository, ContextoConta contextoConta,
                            ProdutoService produtoService) {
        this.encomendaRepository = encomendaRepository;
        this.contextoConta = contextoConta;
        this.produtoService = produtoService;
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

    @Transactional
    public Encomenda cadastrar(CadastrarEncomendaRequest request, UUID autorId) {
        // CA1 / Alternativas: nem descrição nem itens => rejeitar
        boolean semDescricao = request.descricao() == null || request.descricao().isBlank();
        boolean semItens = request.itens() == null || request.itens().isEmpty();
        if (semDescricao && semItens) {
            throw new RegraNegocioException(
                    "Erro! É necessário informar uma descrição ou pelo menos um item para a encomenda.");
        }

        // ADR dinheiro: validar escala do totalCombinado
        try {
            request.totalCombinado().setScale(2, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException e) {
            throw new RegraNegocioException("Erro! O total combinado deve ter no máximo 2 casas decimais.");
        }

        // CA3: idempotência por operacaoId
        if (request.operacaoId() != null) {
            var existente = encomendaRepository.findById(request.operacaoId());
            if (existente.isPresent()) {
                Encomenda enc = existente.get();
                // Verifica isolamento de tenant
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
                request.contatoOpcional() != null ? request.contatoOpcional().trim() : null,
                request.descricao() != null ? request.descricao().trim() : null,
                totalNormalizado,
                request.entregaPrevista(),
                SituacaoEncomenda.ABERTA,  // CA2: começa como ABERTA, sem venda ou recebimento
                itens
        );

        // CA3: usar operacaoId como ID da entidade quando fornecido (idempotência)
        // A entidade usará UUID gerado automaticamente pelo JPA; para CA3 usamos findById acima.
        return encomendaRepository.save(encomenda);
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
                .map(i -> new ItemEncomenda(
                        i.produtoId(),
                        i.descricaoSnapshot().trim(),
                        i.quantidade(),
                        i.precoUnitario()
                ))
                .toList();
    }

}
