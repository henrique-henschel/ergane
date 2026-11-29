package br.app.ergane.api.vendas.registro.controller;

import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.vendas.registro.dto.RegistrarVendaRequest;
import br.app.ergane.api.vendas.registro.dto.VendaRegistradaResponse;
import br.app.ergane.api.vendas.registro.exception.RegistroVendaException;
import br.app.ergane.api.vendas.registro.service.RegistrarVendaService;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.Map;

@RestController
@RequestMapping("/api/vendas")
public class RegistrarVendaController {

    private final RegistrarVendaService vendas;

    public RegistrarVendaController(RegistrarVendaService vendas) {
        this.vendas = vendas;
    }

    @PostMapping
    @ApiResponse(responseCode = "201", description = "Venda registrada ou registro repetido com a mesma chave",
            useReturnTypeSchema = true)
    public ResponseEntity<VendaRegistradaResponse> registrar(
            @Parameter(description = "Identificador da operação, gerado pelo cliente (ex.: UUID)")
            @RequestHeader("Idempotency-Key")
            @NotBlank(message = "Informe o identificador da operação.")
            @Size(max = 100, message = "O identificador da operação deve ter no máximo 100 caracteres.")
            String chaveOperacao,
            @Valid @RequestBody RegistrarVendaRequest dados,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        VendaRegistradaResponse venda = vendas.registrar(dados, chaveOperacao.trim(), usuario.usuarioId());
        return ResponseEntity.created(URI.create("/api/vendas/" + venda.id()))
                .cacheControl(CacheControl.noStore())
                .body(venda);
    }

    @ExceptionHandler(RegistroVendaException.class)
    public ResponseEntity<ProblemDetail> falhaNoRegistro(RegistroVendaException ex) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(ex.getStatus(), ex.getMessage());
        problema.setProperty("codigo", ex.getCodigo());
        problema.setProperty("campos", Map.of(ex.getCampo(), ex.getMessage()));
        return ResponseEntity.status(ex.getStatus()).cacheControl(CacheControl.noStore()).body(problema);
    }
}
