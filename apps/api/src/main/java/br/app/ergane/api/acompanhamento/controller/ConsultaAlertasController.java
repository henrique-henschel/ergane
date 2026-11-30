package br.app.ergane.api.acompanhamento.controller;

import br.app.ergane.api.acompanhamento.service.ConsultaAlertasService;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ConsultaAlertasController {
    private final ConsultaAlertasService alertas;

    public ConsultaAlertasController(ConsultaAlertasService alertas) {
        this.alertas = alertas;
    }

    @GetMapping("/api/alertas")
    public ResponseEntity<ConsultaAlertasService.Pagina> consultar(@AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(defaultValue = "0") @PositiveOrZero int pagina) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(alertas.consultar(usuario, pagina));
    }
}
