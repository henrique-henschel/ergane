package br.app.ergane.api.operacao.controller;

import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.operacao.dto.AlterarSituacaoEncomendaRequest;
import br.app.ergane.api.operacao.dto.CadastrarEncomendaRequest;
import br.app.ergane.api.operacao.dto.CancelarEncomendaRequest;
import br.app.ergane.api.operacao.dto.ConcluirEncomendaRequest;
import br.app.ergane.api.operacao.dto.ConsultaEncomendasFiltro;
import br.app.ergane.api.operacao.dto.ConsultaEncomendasResponse;
import br.app.ergane.api.operacao.dto.EditarEncomendaRequest;
import br.app.ergane.api.operacao.dto.EncomendaDetalheResponse;
import br.app.ergane.api.operacao.dto.EncomendaResponse;
import br.app.ergane.api.operacao.service.EncomendaService;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/encomendas")
@Tag(name = "Encomendas", description = "UC14–UC19: cadastro e acompanhamento de encomendas")
public class EncomendaController {

    private final EncomendaService encomendaService;

    public EncomendaController(EncomendaService encomendaService) {
        this.encomendaService = encomendaService;
    }

    /** UC15: lista encomendas com filtros combináveis, paginação e resumo financeiro separado. */
    @GetMapping
    public ResponseEntity<ConsultaEncomendasResponse> listar(@Valid @ModelAttribute ConsultaEncomendasFiltro filtro) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(encomendaService.consultar(filtro));
    }

    /** UC15: consulta o detalhe da encomenda com itens, histórico de situação e dados financeiros separados. */
    @GetMapping("/{id}")
    public ResponseEntity<EncomendaDetalheResponse> buscar(@PathVariable UUID id) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(encomendaService.detalhar(id));
    }

    /** UC14: cadastra encomenda (suporta Idempotency-Key opcional ou operacaoId no corpo). */
    @PostMapping
    @ApiResponse(responseCode = "201", description = "Encomenda cadastrada ou cadastro repetido com a mesma chave",
            useReturnTypeSchema = true)
    public ResponseEntity<EncomendaResponse> cadastrar(
            @Parameter(description = "Identificador da operação, gerado pelo cliente (ex.: UUID)")
            @RequestHeader(value = "Idempotency-Key", required = false)
            @Size(max = 100, message = "Erro! O identificador da operação deve ter no máximo 100 caracteres.")
            String chaveOperacao,
            @Valid @RequestBody CadastrarEncomendaRequest request,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {

        var encomenda = encomendaService.cadastrar(request, chaveOperacao, usuario.usuarioId());
        URI local = URI.create("/api/encomendas/" + encomenda.getId());
        return ResponseEntity.created(local)
                .cacheControl(CacheControl.noStore())
                .body(EncomendaResponse.de(encomenda));
    }

    /** UC16: edita encomenda preservando histórico e recebimentos já declarados. */
    @PutMapping("/{id}")
    public ResponseEntity<EncomendaDetalheResponse> editar(
            @PathVariable UUID id,
            @Parameter(description = "Identificador da operação, gerado pelo cliente (ex.: UUID)")
            @RequestHeader(value = "Idempotency-Key", required = false)
            @Size(max = 100, message = "Erro! O identificador da operação deve ter no máximo 100 caracteres.")
            String chaveOperacao,
            @Valid @RequestBody EditarEncomendaRequest request,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        if (chaveOperacao != null && chaveOperacao.isBlank()) {
            throw new RegraNegocioException("Erro! O identificador da operação não pode estar em branco.");
        }
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(encomendaService.editar(id, request, chaveOperacao, usuario.usuarioId()));
    }

    /** UC17: atualiza o andamento operacional da encomenda segundo as transições permitidas (D04). */
    @RequestMapping(value = "/{id}/situacao",
            method = {RequestMethod.PATCH, RequestMethod.PUT, RequestMethod.POST})
    public ResponseEntity<EncomendaDetalheResponse> atualizarSituacao(
            @PathVariable UUID id,
            @Parameter(description = "Identificador da operação, gerado pelo cliente (ex.: UUID)")
            @RequestHeader("Idempotency-Key")
            @NotBlank(message = "Erro! Informe o identificador da operação.")
            @Size(max = 100, message = "Erro! O identificador da operação deve ter no máximo 100 caracteres.")
            String chaveOperacao,
            @Valid @RequestBody AlterarSituacaoEncomendaRequest request,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(encomendaService.atualizarSituacao(id, request, chaveOperacao.trim(), usuario.usuarioId()));
    }

    /** UC18: conclui a encomenda e vincula a única venda correspondente com obrigação financeira compartilhada. */
    @PostMapping({"/{id}/concluir", "/{id}/conclusao"})
    public ResponseEntity<EncomendaDetalheResponse> concluir(
            @PathVariable UUID id,
            @Parameter(description = "Identificador da operação, gerado pelo cliente (ex.: UUID)")
            @RequestHeader("Idempotency-Key")
            @NotBlank(message = "Erro! Informe o identificador da operação.")
            @Size(max = 100, message = "Erro! O identificador da operação deve ter no máximo 100 caracteres.")
            String chaveOperacao,
            @Valid @RequestBody ConcluirEncomendaRequest request,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(encomendaService.concluir(id, request, chaveOperacao.trim(), usuario.usuarioId()));
    }

    /** UC19: cancela a encomenda mantendo histórico e recebimentos preservados. */
    @PostMapping({"/{id}/cancelar", "/{id}/cancelamento"})
    public ResponseEntity<EncomendaDetalheResponse> cancelar(
            @PathVariable UUID id,
            @Parameter(description = "Identificador da operação, gerado pelo cliente (ex.: UUID)")
            @RequestHeader("Idempotency-Key")
            @NotBlank(message = "Erro! Informe o identificador da operação.")
            @Size(max = 100, message = "Erro! O identificador da operação deve ter no máximo 100 caracteres.")
            String chaveOperacao,
            @Valid @RequestBody CancelarEncomendaRequest request,
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(encomendaService.cancelar(id, request, chaveOperacao.trim(), usuario.usuarioId()));
    }

}
