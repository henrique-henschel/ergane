package br.app.ergane.api.operacao.controller;

import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.operacao.dto.CadastrarEncomendaRequest;
import br.app.ergane.api.operacao.dto.EncomendaResponse;
import br.app.ergane.api.operacao.service.EncomendaService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/encomendas")
@Tag(name = "Encomendas", description = "UC14–UC19: cadastro e acompanhamento de encomendas")
public class EncomendaController {

    private final EncomendaService encomendaService;

    public EncomendaController(EncomendaService encomendaService) {
        this.encomendaService = encomendaService;
    }

    @GetMapping
    public List<EncomendaResponse> listar() {
        return encomendaService.listar().stream()
                .map(EncomendaResponse::de)
                .toList();
    }

    @GetMapping("/{id}")
    public EncomendaResponse buscar(@PathVariable UUID id) {
        return EncomendaResponse.de(encomendaService.buscar(id));
    }

    @PostMapping
    public ResponseEntity<EncomendaResponse> cadastrar(
            @Valid @RequestBody CadastrarEncomendaRequest request,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {

        var encomenda = encomendaService.cadastrar(request, usuario.usuarioId());
        URI local = URI.create("/api/encomendas/" + encomenda.getId());
        return ResponseEntity.created(local).body(EncomendaResponse.de(encomenda));
    }

}
