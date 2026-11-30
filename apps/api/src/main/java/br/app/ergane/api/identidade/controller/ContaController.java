package br.app.ergane.api.identidade.controller;

import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.dto.AlterarNomeRequest;
import br.app.ergane.api.identidade.dto.ConfirmacaoSenhaRequest;
import br.app.ergane.api.identidade.dto.ContaDetalhesResponse;
import br.app.ergane.api.identidade.dto.ContaResumoResponse;
import br.app.ergane.api.identidade.dto.MembroEquipeResponse;
import br.app.ergane.api.identidade.exception.LoginBloqueadoException;
import br.app.ergane.api.identidade.exception.SenhaConfirmacaoInvalidaException;
import br.app.ergane.api.identidade.service.ContaService;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/contas")
public class ContaController {

    private final ContaService contaService;

    public ContaController(ContaService contaService) {
        this.contaService = contaService;
    }

    @GetMapping
    public ResponseEntity<List<ContaResumoResponse>> listar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return resposta(contaService.listarAutorizadas(usuario.usuarioId()));
    }

    @GetMapping("/{contaId}")
    public ResponseEntity<ContaDetalhesResponse> consultar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                                          @PathVariable UUID contaId) {
        return resposta(contaService.consultarContaAtiva(usuario, contaId));
    }

    @PutMapping("/{contaId}")
    public ResponseEntity<ContaDetalhesResponse> atualizar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                                          @PathVariable UUID contaId,
                                                          @Valid @RequestBody AlterarNomeRequest request) {
        return resposta(contaService.atualizarNome(usuario, contaId, request));
    }

    @GetMapping("/{contaId}/acessos")
    public ResponseEntity<List<MembroEquipeResponse>> listarEquipe(
            @AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable UUID contaId) {
        return resposta(contaService.listarEquipe(usuario, contaId));
    }

    @PostMapping("/{contaId}/acessos/{acessoId}/revogar")
    public ResponseEntity<Void> revogar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                        @PathVariable UUID contaId, @PathVariable UUID acessoId,
                                        @Valid @RequestBody ConfirmacaoSenhaRequest request) {
        var resultado = contaService.revogarAcesso(usuario, contaId, acessoId, request);
        return switch (resultado.situacao()) {
            case INVALIDO -> throw new SenhaConfirmacaoInvalidaException();
            case BLOQUEADO -> throw new LoginBloqueadoException(resultado.segundosEspera());
            case SUCESSO -> ResponseEntity.noContent().cacheControl(CacheControl.noStore())
                    .header(HttpHeaders.PRAGMA, "no-cache").build();
        };
    }

    private <T> ResponseEntity<T> resposta(T dados) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header(HttpHeaders.PRAGMA, "no-cache")
                .body(dados);
    }
}
