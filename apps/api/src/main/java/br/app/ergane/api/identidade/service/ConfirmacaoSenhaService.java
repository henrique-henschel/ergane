package br.app.ergane.api.identidade.service;

import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.exception.FalhaAutenticacaoException;
import br.app.ergane.api.identidade.model.Sessao;
import br.app.ergane.api.identidade.model.TentativaLogin;
import br.app.ergane.api.identidade.model.Usuario;
import br.app.ergane.api.identidade.repository.SessaoRepository;
import br.app.ergane.api.identidade.repository.TentativaLoginRepository;
import br.app.ergane.api.identidade.repository.UsuarioRepository;
import br.app.ergane.api.identidade.service.GestaoSessaoService.SituacaoAcao;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
public class ConfirmacaoSenhaService {

    private final SessaoRepository sessaoRepository;
    private final UsuarioRepository usuarioRepository;
    private final TentativaLoginRepository tentativaRepository;
    private final ValidacaoSessaoService validacaoSessaoService;
    private final PasswordEncoder passwordEncoder;
    private final String hashSimulado;

    public ConfirmacaoSenhaService(SessaoRepository sessaoRepository, UsuarioRepository usuarioRepository,
                                   TentativaLoginRepository tentativaRepository,
                                   ValidacaoSessaoService validacaoSessaoService, PasswordEncoder passwordEncoder) {
        this.sessaoRepository = sessaoRepository;
        this.usuarioRepository = usuarioRepository;
        this.tentativaRepository = tentativaRepository;
        this.validacaoSessaoService = validacaoSessaoService;
        this.passwordEncoder = passwordEncoder;
        this.hashSimulado = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    // A confirmação e os bloqueios fazem parte da transação da operação protegida.
    Confirmacao confirmar(UsuarioAutenticado autenticado, String senha) {
        String email = usuarioRepository.buscarEmailPorId(autenticado.usuarioId())
                .orElseThrow(FalhaAutenticacaoException::new);
        tentativaRepository.criarSeAusente(email, Instant.now());
        TentativaLogin tentativa = tentativaRepository.buscarComBloqueio(email);
        bloquearUsuario(autenticado.usuarioId());
        bloquearSessaoAtual(autenticado);
        Instant agora = Instant.now();
        if (tentativa.estaBloqueada(agora)) {
            return new Confirmacao(SituacaoAcao.BLOQUEADO, segundosRestantes(agora, tentativa.getBloqueadoAte()));
        }

        Usuario usuario = usuarioRepository.findById(autenticado.usuarioId())
                .orElseThrow(FalhaAutenticacaoException::new);
        String hash = usuario.getSenhaHash();
        boolean possuiHash = hash != null && !hash.isBlank();
        boolean correta = passwordEncoder.matches(senha, possuiHash ? hash : hashSimulado);
        agora = Instant.now();
        if (!possuiHash || !correta) {
            tentativa.registrarFalha(agora);
            if (tentativa.estaBloqueada(agora)) {
                return new Confirmacao(SituacaoAcao.BLOQUEADO, segundosRestantes(agora, tentativa.getBloqueadoAte()));
            }
            return new Confirmacao(SituacaoAcao.INVALIDO, 0);
        }
        tentativa.reiniciar(agora);
        return new Confirmacao(SituacaoAcao.SUCESSO, 0);
    }

    void bloquearUsuario(UUID usuarioId) {
        if (!usuarioRepository.bloquearEConsultarAtivo(usuarioId).orElse(false)) {
            throw new FalhaAutenticacaoException();
        }
    }

    Sessao bloquearSessaoAtual(UsuarioAutenticado usuario) {
        Sessao atual = sessaoRepository.buscarPorIdComBloqueio(usuario.sessaoId())
                .orElseThrow(FalhaAutenticacaoException::new);
        validacaoSessaoService.validarEstado(atual, usuario.usuarioId(), usuario.tokenAcessoId());
        return atual;
    }

    private long segundosRestantes(Instant agora, Instant bloqueadoAte) {
        Duration restante = Duration.between(agora, bloqueadoAte);
        return Math.max(1, restante.getSeconds() + (restante.getNano() > 0 ? 1 : 0));
    }

    record Confirmacao(SituacaoAcao situacao, long segundosEspera) {
    }
}
