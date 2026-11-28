package br.app.ergane.api.identidade.service;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.app.ergane.api.identidade.model.AcessoNegocio;
import br.app.ergane.api.identidade.model.Conta;
import br.app.ergane.api.identidade.model.PapelConta;
import br.app.ergane.api.identidade.repository.AcessoNegocioRepository;
import br.app.ergane.api.identidade.repository.ContaRepository;
import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;

@Service
public class ContaService {

    private final ContaRepository contaRepository;
    private final AcessoNegocioRepository acessoNegocioRepository;

    public ContaService(ContaRepository contaRepository, AcessoNegocioRepository acessoNegocioRepository) {
        this.contaRepository = contaRepository;
        this.acessoNegocioRepository = acessoNegocioRepository;
    }

    @Transactional
    public ContaCriada criarComProprietario(UUID usuarioId, String nome) {
        Conta conta = contaRepository.saveAndFlush(new Conta(nome));

        //automaticamente cria o acesso do usuário que criou a conta como proprietário
        AcessoNegocio acesso = acessoNegocioRepository.saveAndFlush(
                new AcessoNegocio(usuarioId, conta.getId(), PapelConta.PROPRIETARIO));
        return new ContaCriada(conta.getId(), acesso.getId(), acesso.getPapel());
    }

    public record ContaCriada(UUID contaId, UUID acessoNegocioId, PapelConta papel) {

    }

    @Transactional(readOnly = true)
    public void validarAcesso(UUID usuarioId, UUID contaId) {
        acessoNegocioRepository.findByUsuarioIdAndContaIdAndAtivoTrue(usuarioId, contaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Erro! Conta não encontrada."));
    }

}
