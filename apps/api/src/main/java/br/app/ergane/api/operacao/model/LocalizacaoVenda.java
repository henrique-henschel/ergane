package br.app.ergane.api.operacao.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.math.BigDecimal;
import java.time.Instant;

/** Posição declarada pelo dispositivo no momento da captura. */
@Embeddable
public record LocalizacaoVenda(
        @Column(name = "localizacao_latitude", precision = 7, scale = 5) BigDecimal latitude,
        @Column(name = "localizacao_longitude", precision = 8, scale = 5) BigDecimal longitude,
        @Column(name = "localizacao_precisao_metros", precision = 5, scale = 1) BigDecimal precisaoMetros,
        @Column(name = "localizacao_capturada_em") Instant capturadaEm
) {
    @Override
    public String toString() {
        return "LocalizacaoVenda[oculta]";
    }
}
