package br.app.ergane.api.catalogo.controller;

import br.app.ergane.api.catalogo.dto.ProdutoRequest;
import br.app.ergane.api.catalogo.dto.ProdutoResponse;
import br.app.ergane.api.catalogo.model.Produto;
import br.app.ergane.api.catalogo.service.ProdutoService;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/produtos")
public class ProdutoController {

    private final ProdutoService produtoService;

    public ProdutoController(ProdutoService produtoService) {
        this.produtoService = produtoService;
    }

    @GetMapping("/{id}")
    public ProdutoResponse buscar(@PathVariable UUID id) {
        return ProdutoResponse.de(produtoService.buscar(id));
    }

    @PostMapping
    @ApiResponse(responseCode = "201", description = "Produto cadastrado ou cadastro repetido com a mesma chave",
            useReturnTypeSchema = true)
    public ResponseEntity<ProdutoResponse> cadastrar(
            @Parameter(description = "Identificador da operação, gerado pelo cliente (ex.: UUID)")
            @RequestHeader("Idempotency-Key")
            @NotBlank(message = "Erro! Informe o identificador da operação.")
            @Size(max = 100, message = "Erro! O identificador da operação deve ter no máximo 100 caracteres.")
            String chaveOperacao,
            @Valid @RequestBody ProdutoRequest request,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        Produto produto = produtoService.cadastrar(request, chaveOperacao.trim(), usuario.usuarioId());
        URI local = URI.create("/api/produtos/" + produto.getId());
        return ResponseEntity.created(local).body(ProdutoResponse.de(produto));
    }

}
