package br.app.ergane.api.catalogo.service;

import br.app.ergane.api.catalogo.dto.ProdutoRequest;
import br.app.ergane.api.catalogo.model.Produto;
import br.app.ergane.api.catalogo.repository.ProdutoRepository;
import br.app.ergane.api.compartilhado.exception.CampoEmConflitoException;
import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.consistencia.model.TipoOperacao;
import br.app.ergane.api.consistencia.service.OperacaoIdempotenteService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
public class ProdutoService {

    private final ProdutoRepository produtoRepository;
    private final CategoriaService categoriaService;
    private final OperacaoIdempotenteService operacoes;
    private final ContextoConta contextoConta;

    public ProdutoService(ProdutoRepository produtoRepository, CategoriaService categoriaService,
                          OperacaoIdempotenteService operacoes, ContextoConta contextoConta) {
        this.produtoRepository = produtoRepository;
        this.categoriaService = categoriaService;
        this.operacoes = operacoes;
        this.contextoConta = contextoConta;
    }

    @Transactional(readOnly = true)
    public Produto buscar(UUID id) {
        return produtoRepository.findByContaIdAndId(contextoConta.getContaId(), id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Erro! Produto não encontrado."));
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

        Produto produto = produtoRepository.save(new Produto(contaId, dados.categoriaId(), nome, diferenciador,
                textoOpcional(dados.descricao()), dados.precoVenda(), dados.custoUnitario(), dados.validade(),
                autorId));
        operacoes.registrarConclusao(TipoOperacao.CADASTRAR_PRODUTO, chaveOperacao, hash, produto.getId());
        return produto;
    }

    // UC03 CA2: nomes iguais só convivem com diferenciadores distintos
    private void validarNomeDisponivel(UUID contaId, String nome, String diferenciador) {
        if (!produtoRepository.existeAtivoComNomeEDiferenciador(contaId, nome,
                diferenciador == null ? "" : diferenciador)) {
            return;
        }
        String mensagem = diferenciador == null
                ? "Erro! Já existe um produto com este nome. Informe um diferenciador (ex.: tamanho, sabor)."
                : "Erro! Já existe um produto com este nome e diferenciador.";
        throw new CampoEmConflitoException("diferenciador", mensagem);
    }

    private static String textoOpcional(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }

}
