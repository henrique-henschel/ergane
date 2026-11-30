package br.app.ergane.api.identidade.service;

import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.dto.AlterarNomeRequest;
import br.app.ergane.api.identidade.dto.PerfilResponse;
import br.app.ergane.api.identidade.exception.FalhaAutenticacaoException;
import br.app.ergane.api.identidade.model.PreferenciasThiago;
import br.app.ergane.api.identidade.model.Usuario;
import br.app.ergane.api.identidade.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class PerfilService {

    private final UsuarioRepository usuarioRepository;
    private final ConfirmacaoSenhaService confirmacaoSenhaService;

    public PerfilService(UsuarioRepository usuarioRepository, ConfirmacaoSenhaService confirmacaoSenhaService) {
        this.usuarioRepository = usuarioRepository;
        this.confirmacaoSenhaService = confirmacaoSenhaService;
    }

    @Transactional(readOnly = true)
    public PerfilResponse consultar(UsuarioAutenticado autenticado) {
        return perfil(buscarUsuarioAtivo(autenticado.usuarioId()));
    }

    @Transactional
    public PerfilResponse atualizarNome(UsuarioAutenticado autenticado, AlterarNomeRequest request) {
        confirmacaoSenhaService.bloquearUsuario(autenticado.usuarioId());
        confirmacaoSenhaService.bloquearSessaoAtual(autenticado);
        Usuario usuario = buscarUsuarioAtivo(autenticado.usuarioId());
        usuario.renomear(request.nome());
        return perfil(usuario);
    }

    @Transactional(readOnly = true)
    public PreferenciasThiago consultarPreferenciasThiago(UsuarioAutenticado autenticado) {
        return buscarUsuarioAtivo(autenticado.usuarioId()).getPreferenciasThiago();
    }

    @Transactional
    public PreferenciasThiago atualizarPreferenciasThiago(UsuarioAutenticado autenticado, PreferenciasThiago preferencias) {
        confirmacaoSenhaService.bloquearUsuario(autenticado.usuarioId());
        confirmacaoSenhaService.bloquearSessaoAtual(autenticado);
        buscarUsuarioAtivo(autenticado.usuarioId()).atualizarPreferenciasThiago(preferencias);
        return preferencias;
    }

    private Usuario buscarUsuarioAtivo(UUID usuarioId) {
        return usuarioRepository.findById(usuarioId).filter(Usuario::isAtivo)
                .orElseThrow(FalhaAutenticacaoException::new);
    }

    private PerfilResponse perfil(Usuario usuario) {
        return new PerfilResponse(usuario.getId(), usuario.getNome(), usuario.getEmail());
    }
}
