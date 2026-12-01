package br.app.ergane.api.vendas.consulta.controller;

import br.app.ergane.api.vendas.consulta.dto.ConsultaVendasFiltro;
import br.app.ergane.api.vendas.consulta.dto.ConsultaVendasResponse;
import br.app.ergane.api.vendas.consulta.dto.VendaDetalheResponse;
import br.app.ergane.api.vendas.consulta.service.ConsultaVendasService;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/vendas")
public class ConsultaVendasController {

    private final ConsultaVendasService consultaVendasService;

    public ConsultaVendasController(ConsultaVendasService consultaVendasService) {
        this.consultaVendasService = consultaVendasService;
    }

    @GetMapping
    public ResponseEntity<ConsultaVendasResponse> listar(
            @Valid @ModelAttribute ConsultaVendasFiltro filtro,
            @RequestParam(defaultValue = "false") boolean incluirItens) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(consultaVendasService.listar(filtro, incluirItens));
    }

    @GetMapping("/{id}")
    public ResponseEntity<VendaDetalheResponse> detalhar(@PathVariable UUID id) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(consultaVendasService.detalhar(id));
    }
}