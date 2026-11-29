package br.app.ergane.api.catalogo.service;

import br.app.ergane.api.catalogo.model.Categoria;
import br.app.ergane.api.catalogo.repository.CategoriaRepository;
import br.app.ergane.api.catalogo.repository.ProdutoRepository;
import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;
    private final ProdutoRepository produtoRepository;
    private final ContextoConta contextoConta;

    public CategoriaService(CategoriaRepository categoriaRepository, ProdutoRepository produtoRepository,
                            ContextoConta contextoConta) {
        this.categoriaRepository = categoriaRepository;
        this.produtoRepository = produtoRepository;
        this.contextoConta = contextoConta;
    }

    @Transactional(readOnly = true)
    public List<Categoria> listar() {
        return categoriaRepository.findAllByContaIdOrderByNomeAsc(contextoConta.getContaId());
    }

    @Transactional(readOnly = true)
    public Categoria buscar(UUID id) {
        return categoriaRepository.findByContaIdAndId(contextoConta.getContaId(), id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Erro! Categoria não encontrada."));
    }

    @Transactional
    public Categoria criar(String nome) {
        String nomeLimpo = nome.trim();

        if (categoriaRepository.existsByContaIdAndNomeIgnoreCase(contextoConta.getContaId(), nomeLimpo)) {
            throw new RegraNegocioException("Erro! Já existe uma categoria com este nome.");
        }

        return categoriaRepository.save(new Categoria(contextoConta.getContaId(), nomeLimpo));
    }

    @Transactional
    public Categoria renomear(UUID id, String nome) {
        Categoria categoria = buscar(id);
        String nomeLimpo = nome.trim();

        if (categoriaRepository.existsByContaIdAndNomeIgnoreCaseAndIdNot(contextoConta.getContaId(), nomeLimpo, id)) {
            throw new RegraNegocioException("Erro! Já existe uma categoria com este nome.");
        }

        categoria.renomear(nomeLimpo);
        return categoria;
    }

    @Transactional
    public void excluir(UUID id) {
        Categoria categoria = buscar(id);

        if (produtoRepository.existsByContaIdAndCategoriaId(contextoConta.getContaId(), id)) {
            throw new RegraNegocioException("Erro! Não é possível excluir uma categoria com produtos vinculados.");
        }

        categoriaRepository.delete(categoria);
    }

}
