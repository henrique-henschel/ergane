package br.app.ergane.api.identidade.service;

import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.dto.ContaSelecionadaResponse;
import br.app.ergane.api.identidade.dto.SelecionarContaRequest;
import br.app.ergane.api.identidade.exception.FalhaAutenticacaoException;
import br.app.ergane.api.identidade.model.Sessao;
import br.app.ergane.api.identidade.repository.SessaoRepository;
import br.app.ergane.api.identidade.repository.UsuarioRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import java.util.UUID;

@Service
@Validated
public class SelecaoContaService {

    private final SessaoRepository sessaoRepository;
    private final ValidacaoSessaoService validacaoSessaoService;
    private final ContaService contaService;
    private final UsuarioRepository usuarioRepository;

    public SelecaoContaService(SessaoRepository sessaoRepository, ValidacaoSessaoService validacaoSessaoService,
                               ContaService contaService, UsuarioRepository usuarioRepository) {
        this.sessaoRepository = sessaoRepository;
        this.validacaoSessaoService = validacaoSessaoService;
        this.contaService = contaService;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public ContaSelecionadaResponse consultar(@NotNull UsuarioAutenticado usuario) {
        UsuarioAutenticado atual = validacaoSessaoService.validar(
                usuario.usuarioId(), usuario.sessaoId(), usuario.tokenAcessoId());
        UUID contaId = atual.contaAtivaId();
        return new ContaSelecionadaResponse(contaService.temAcesso(atual.usuarioId(), contaId) ? contaId : null);
    }

    @Transactional
    public ContaSelecionadaResponse selecionar(@NotNull UsuarioAutenticado usuario,
                                               @NotNull @Valid SelecionarContaRequest request) {
        if (!usuarioRepository.bloquearEConsultarAtivo(usuario.usuarioId()).orElse(false)) {
            throw new FalhaAutenticacaoException();
        }
        Sessao sessao = sessaoRepository.buscarPorIdComBloqueio(usuario.sessaoId())
                .orElseThrow(FalhaAutenticacaoException::new);
        validacaoSessaoService.validarEstado(sessao, usuario.usuarioId(), usuario.tokenAcessoId());
        contaService.validarAcesso(usuario.usuarioId(), request.contaId());
        sessao.selecionarConta(request.contaId());
        usuarioRepository.findById(usuario.usuarioId())
                .orElseThrow(FalhaAutenticacaoException::new)
                .registrarUltimaConta(request.contaId());
        sessaoRepository.flush();
        return new ContaSelecionadaResponse(request.contaId());
    }
}
