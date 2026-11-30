package br.app.ergane.api.declaracoesfinanceiras.controller;

import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.declaracoesfinanceiras.dto.InformarRecebimentoRequest;
import br.app.ergane.api.declaracoesfinanceiras.dto.RecebimentoInformadoResponse;
import br.app.ergane.api.declaracoesfinanceiras.service.RecebimentoInformadoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/vendas/{vendaId}/recebimentos")
public class RecebimentoInformadoController {

    private final RecebimentoInformadoService recebimentoService;

    public RecebimentoInformadoController(RecebimentoInformadoService recebimentoService) {
        this.recebimentoService = recebimentoService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RecebimentoInformadoResponse informar(
            @PathVariable UUID vendaId,
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody InformarRecebimentoRequest request) {
        return recebimentoService.informar(usuario, vendaId, request);
    }
}
