package br.app.ergane.api.catalogo.controller;

import br.app.ergane.api.catalogo.dto.ArquivarProdutoRequest;
import br.app.ergane.api.catalogo.dto.AjusteQuantidadeRequest;
import br.app.ergane.api.catalogo.dto.ConsultaProdutosFiltro;
import br.app.ergane.api.catalogo.dto.EditarProdutoRequest;
import br.app.ergane.api.catalogo.dto.ProdutoRequest;
import br.app.ergane.api.catalogo.dto.MovimentoEstoqueRequest;
import br.app.ergane.api.catalogo.dto.ProdutoResponse;
import br.app.ergane.api.catalogo.dto.ProdutosPaginaResponse;
import br.app.ergane.api.catalogo.model.Produto;
import br.app.ergane.api.catalogo.service.ProdutoService;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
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

    /** UC04: dados da conta selecionada; no-store para não reaproveitar entre contas (RT01). */
    @GetMapping
    public ResponseEntity<ProdutosPaginaResponse> listar(@Valid @ModelAttribute ConsultaProdutosFiltro filtro) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(produtoService.listar(filtro));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProdutoResponse> buscar(@PathVariable UUID id) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(produtoService.detalhar(id));
    }

    @PutMapping("/{id}/quantidade")
    public ResponseEntity<ProdutoResponse> ajustarQuantidade(
            @PathVariable UUID id,
            @Valid @RequestBody AjusteQuantidadeRequest request) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(produtoService.ajustarQuantidade(id, request.saldo()));
    }

    @PostMapping("/{id}/movimentos")
    public ResponseEntity<ProdutoResponse> movimentarEstoque(
            @PathVariable UUID id,
            @RequestHeader("Idempotency-Key") @NotBlank @Size(max = 100) String chaveOperacao,
            @Valid @RequestBody MovimentoEstoqueRequest request,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(
                produtoService.movimentarEstoque(id, request.delta(), chaveOperacao.trim(), usuario.usuarioId()));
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

    /** UC05: 409 se a versão enviada não for a atual; nada é sobrescrito. */
    @PutMapping("/{id}")
    public ProdutoResponse editar(@PathVariable UUID id, @Valid @RequestBody EditarProdutoRequest request) {
        return produtoService.editar(id, request);
    }

    /** UC06: repetir a ação (mesma chave ou produto já arquivado) não gera novo efeito. */
    @PostMapping("/{id}/arquivamento")
    public ProdutoResponse arquivar(
            @PathVariable UUID id,
            @Parameter(description = "Identificador da operação, gerado pelo cliente (ex.: UUID)")
            @RequestHeader("Idempotency-Key")
            @NotBlank(message = "Erro! Informe o identificador da operação.")
            @Size(max = 100, message = "Erro! O identificador da operação deve ter no máximo 100 caracteres.")
            String chaveOperacao,
            @Valid @RequestBody ArquivarProdutoRequest request) {
        return produtoService.arquivar(id, request.versao(), chaveOperacao.trim());
    }

}
