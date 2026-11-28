package br.app.ergane.api.identidade.service;

import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.dto.ConfirmacaoSenhaRequest;
import br.app.ergane.api.identidade.dto.RevogacaoSessaoResponse;
import br.app.ergane.api.identidade.dto.RevogacaoTodasSessoesResponse;
import br.app.ergane.api.identidade.dto.SessaoResumoResponse;
import br.app.ergane.api.identidade.model.Sessao;
import br.app.ergane.api.identidade.repository.SessaoRepository;
import br.app.ergane.api.identidade.service.ConfirmacaoSenhaService.Confirmacao;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@Validated
public class GestaoSessaoService {

    private final SessaoRepository sessaoRepository;
    private final ValidacaoSessaoService validacaoSessaoService;
    private final ConfirmacaoSenhaService confirmacaoSenhaService;

    public GestaoSessaoService(SessaoRepository sessaoRepository, ValidacaoSessaoService validacaoSessaoService,
                               ConfirmacaoSenhaService confirmacaoSenhaService) {
        this.sessaoRepository = sessaoRepository;
        this.validacaoSessaoService = validacaoSessaoService;
        this.confirmacaoSenhaService = confirmacaoSenhaService;
    }

    @Transactional(readOnly = true)
    public List<SessaoResumoResponse> listar(@NotNull UsuarioAutenticado usuario) {
        validacaoSessaoService.validar(usuario.usuarioId(), usuario.sessaoId(), usuario.tokenAcessoId());
        return sessaoRepository.listarAtivas(usuario.usuarioId(), Instant.now()).stream()
                .map(sessao -> new SessaoResumoResponse(sessao.getId(), sessao.getId().equals(usuario.sessaoId()),
                        sessao.getCriadoEm(), sessao.getExpiraEm(), sessao.getLimiteAbsolutoEm()))
                .toList();
    }

    @Transactional
    public RevogacaoSessaoResponse revogarAtual(@NotNull UsuarioAutenticado usuario) {
        confirmacaoSenhaService.bloquearUsuario(usuario.usuarioId());
        Sessao atual = confirmacaoSenhaService.bloquearSessaoAtual(usuario);
        atual.revogar(Instant.now());
        sessaoRepository.flush();
        return new RevogacaoSessaoResponse(atual.getId(), atual.getRevogadaEm());
    }

    @Transactional
    public ResultadoAcao<RevogacaoSessaoResponse> revogar(@NotNull UsuarioAutenticado usuario,
                                                        @NotNull UUID id,
                                                        @NotNull @Valid ConfirmacaoSenhaRequest request) {
        if (!sessaoRepository.existsByIdAndUsuarioId(id, usuario.usuarioId())) {
            throw naoEncontrada();
        }
        Confirmacao confirmacao = confirmacaoSenhaService.confirmar(usuario, request.senha());
        if (confirmacao.situacao() != SituacaoAcao.SUCESSO) {
            return new ResultadoAcao<>(confirmacao.situacao(), null, confirmacao.segundosEspera());
        }
        Sessao sessao = sessaoRepository.buscarPropriaComBloqueio(id, usuario.usuarioId())
                .orElseThrow(this::naoEncontrada);
        sessao.revogar(Instant.now());
        sessaoRepository.flush();
        return ResultadoAcao.sucesso(new RevogacaoSessaoResponse(sessao.getId(), sessao.getRevogadaEm()));
    }

    @Transactional
    public ResultadoAcao<RevogacaoTodasSessoesResponse> revogarTodas(@NotNull UsuarioAutenticado usuario,
                                                                   @NotNull @Valid ConfirmacaoSenhaRequest request) {
        Confirmacao confirmacao = confirmacaoSenhaService.confirmar(usuario, request.senha());
        if (confirmacao.situacao() != SituacaoAcao.SUCESSO) {
            return new ResultadoAcao<>(confirmacao.situacao(), null, confirmacao.segundosEspera());
        }
        int quantidade = sessaoRepository.revogarTodasAtivas(usuario.usuarioId(), Instant.now());
        return ResultadoAcao.sucesso(new RevogacaoTodasSessoesResponse(quantidade));
    }

    private RecursoNaoEncontradoException naoEncontrada() {
        return new RecursoNaoEncontradoException("Erro! Sessão não encontrada.");
    }

    public enum SituacaoAcao {
        SUCESSO, INVALIDO, BLOQUEADO
    }

    public record ResultadoAcao<T>(SituacaoAcao situacao, T resposta, long segundosEspera) {
        public static <T> ResultadoAcao<T> sucesso(T resposta) {
            return new ResultadoAcao<>(SituacaoAcao.SUCESSO, resposta, 0);
        }
    }
}
