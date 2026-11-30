package br.app.ergane.api.acompanhamento.controller;

import br.app.ergane.api.acompanhamento.dto.MetaDiariaRequest;
import br.app.ergane.api.acompanhamento.dto.MetaDiariaResponse;
import br.app.ergane.api.acompanhamento.service.MetaDiariaService;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vendas/metas/diaria")
public class MetaDiariaController {

    private final MetaDiariaService metas;

    public MetaDiariaController(MetaDiariaService metas) {
        this.metas = metas;
    }

    @GetMapping
    public ResponseEntity<MetaDiariaResponse> consultar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(metas.consultar(usuario));
    }

    @PutMapping
    public ResponseEntity<MetaDiariaResponse> salvar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                                     @Valid @RequestBody MetaDiariaRequest dados) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(metas.salvar(usuario, dados));
    }
}
