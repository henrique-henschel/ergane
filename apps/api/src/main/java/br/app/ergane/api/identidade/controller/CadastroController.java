package br.app.ergane.api.identidade.controller;

import br.app.ergane.api.identidade.dto.CadastroRequest;
import br.app.ergane.api.identidade.dto.CadastroResponse;
import br.app.ergane.api.identidade.service.CadastroService;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

@RestController
@RequestMapping("/api/cadastros")
public class CadastroController {

    private final CadastroService cadastroService;

    public CadastroController(CadastroService cadastroService) {
        this.cadastroService = cadastroService;
    }

    @PostMapping
    @ApiResponse(responseCode = "201", description = "Usuário cadastrado", useReturnTypeSchema = true)
    public ResponseEntity<CadastroResponse> cadastrar(@Valid @RequestBody CadastroRequest request) {
        CadastroResponse cadastro = cadastroService.cadastrar(request);
        return ResponseEntity.created(URI.create("/api/cadastros/" + cadastro.usuarioId()))
                .cacheControl(CacheControl.noStore()).body(cadastro);
    }

}
