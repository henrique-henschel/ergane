package br.app.ergane.api.identidade.controller;

import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.dto.AlterarNomeRequest;
import br.app.ergane.api.identidade.dto.PerfilResponse;
import br.app.ergane.api.identidade.model.PreferenciasThiago;
import br.app.ergane.api.identidade.service.PerfilService;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/perfil")
public class PerfilController {

    private final PerfilService perfilService;

    public PerfilController(PerfilService perfilService) {
        this.perfilService = perfilService;
    }

    @GetMapping
    public ResponseEntity<PerfilResponse> consultar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return resposta(perfilService.consultar(usuario));
    }

    @PutMapping
    public ResponseEntity<PerfilResponse> atualizar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                                     @Valid @RequestBody AlterarNomeRequest request) {
        return resposta(perfilService.atualizarNome(usuario, request));
    }

    @GetMapping("/thiago")
    public ResponseEntity<PreferenciasThiago> consultarThiago(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return resposta(perfilService.consultarPreferenciasThiago(usuario));
    }

    @PutMapping("/thiago")
    public ResponseEntity<PreferenciasThiago> atualizarThiago(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                                            @Valid @RequestBody PreferenciasThiago preferencias) {
        return resposta(perfilService.atualizarPreferenciasThiago(usuario, preferencias));
    }

    private <T> ResponseEntity<T> resposta(T perfil) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header(HttpHeaders.PRAGMA, "no-cache")
                .body(perfil);
    }
}
