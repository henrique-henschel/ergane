package br.app.ergane.api.catalogo.service;

import br.app.ergane.api.catalogo.dto.CategoriaResponse;
import br.app.ergane.api.catalogo.model.Categoria;
import br.app.ergane.api.catalogo.repository.CategoriaRepository;
import br.app.ergane.api.catalogo.repository.ProdutoRepository;
import br.app.ergane.api.compartilhado.exception.CampoEmConflitoException;
import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

@Service
public class CategoriaService {

    private static final String NOME_REPETIDO = "Erro! Já existe uma categoria com este nome.";

    private final CategoriaRepository categoriaRepository;
    private final ProdutoRepository produtoRepository;
    private final ContextoConta contextoConta;

    public CategoriaService(CategoriaRepository categoriaRepository, ProdutoRepository produtoRepository,
                            ContextoConta contextoConta) {
        this.categoriaRepository = categoriaRepository;
        this.produtoRepository = produtoRepository;
        this.contextoConta = contextoConta;
    }

    /** UC07: categorias do negócio por nome, com a quantidade de produtos ativos de cada uma. */
    @Transactional(readOnly = true)
    public List<CategoriaResponse> listar() {
        UUID contaId = contextoConta.getContaId();
        Map<UUID, Long> quantidades = new HashMap<>();
        for (Object[] linha : produtoRepository.contarAtivosPorCategoria(contaId)) {
            quantidades.put((UUID) linha[0], (Long) linha[1]);
        }
        return categoriaRepository.findAllByContaIdOrderByNomeAsc(contaId).stream()
                .map(categoria -> CategoriaResponse.de(categoria, quantidades.getOrDefault(categoria.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public Categoria buscar(UUID id) {
        return categoriaRepository.findByContaIdAndId(contextoConta.getContaId(), id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Erro! Categoria não encontrada."));
    }

    @Transactional(readOnly = true)
    public CategoriaResponse detalhar(UUID id) {
        return responder(buscar(id));
    }

    @Transactional
    public CategoriaResponse criar(String nome) {
        String nomeLimpo = nome.trim();

        if (categoriaRepository.existsByContaIdAndNomeIgnoreCase(contextoConta.getContaId(), nomeLimpo)) {
            throw new CampoEmConflitoException("nome", NOME_REPETIDO);
        }

        Categoria categoria = categoriaRepository.saveAndFlush(new Categoria(contextoConta.getContaId(), nomeLimpo));
        return CategoriaResponse.de(categoria, 0);
    }

    /** UC07 CA2: os produtos apontam para o id, então o novo nome aparece sem refazer vínculos. */
    @Transactional
    public CategoriaResponse renomear(UUID id, String nome, Long versao) {
        Categoria categoria = buscar(id);
        if (!Objects.equals(categoria.getVersao(), versao)) {
            throw new RegraNegocioException(
                    "Erro! Esta categoria foi alterada em outro lugar. Atualize a lista e tente de novo.");
        }
        String nomeLimpo = nome.trim();

        if (categoriaRepository.existsByContaIdAndNomeIgnoreCaseAndIdNot(contextoConta.getContaId(), nomeLimpo, id)) {
            throw new CampoEmConflitoException("nome", NOME_REPETIDO);
        }

        categoria.renomear(nomeLimpo);
        categoriaRepository.flush();
        return responder(categoria);
    }

    /** UC07 CA3: só exclui categoria sem produtos (inclusive arquivados); nada é desvinculado em silêncio. */
    @Transactional
    public void excluir(UUID id) {
        Categoria categoria = buscar(id);

        if (produtoRepository.existsByContaIdAndCategoriaId(contextoConta.getContaId(), id)) {
            throw new RegraNegocioException(
                    "Erro! Não é possível excluir uma categoria com produtos vinculados, inclusive arquivados.");
        }

        categoriaRepository.delete(categoria);
    }

    private CategoriaResponse responder(Categoria categoria) {
        long quantidade = produtoRepository.countByContaIdAndCategoriaIdAndArquivadoEmIsNull(
                categoria.getContaId(), categoria.getId());
        return CategoriaResponse.de(categoria, quantidade);
    }

}
