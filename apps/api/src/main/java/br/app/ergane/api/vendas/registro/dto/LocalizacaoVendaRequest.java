package br.app.ergane.api.vendas.registro.dto;

import br.app.ergane.api.operacao.model.LocalizacaoVenda;
import com.fasterxml.jackson.annotation.JsonIgnore;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import tools.jackson.databind.JsonNode;

import java.math.BigDecimal;
import java.time.Instant;

public record LocalizacaoVendaRequest(
        @Schema(type = "number", minimum = "-90", maximum = "90") JsonNode latitude,
        @Schema(type = "number", minimum = "-180", maximum = "180") JsonNode longitude,
        @Schema(type = "number", minimum = "0.1", maximum = "1000") JsonNode precisaoMetros,
        @NotNull @PastOrPresent Instant capturadaEm
) {
    @AssertTrue(message = "Informe coordenadas numéricas válidas e precisão de até 1.000 metros.")
    @JsonIgnore
    public boolean isCoordenadasValidas() {
        return entre(latitude, "-90", "90", 5)
                && entre(longitude, "-180", "180", 5)
                && entre(precisaoMetros, "0.1", "1000", 1);
    }

    private static boolean entre(JsonNode valor, String min, String max, int escala) {
        if (valor == null || !valor.isNumber() || !Double.isFinite(valor.doubleValue())) return false;
        BigDecimal numero = valor.decimalValue();
        return numero.stripTrailingZeros().scale() <= escala
                && numero.compareTo(new BigDecimal(min)) >= 0
                && numero.compareTo(new BigDecimal(max)) <= 0;
    }

    public LocalizacaoVenda paraModelo() {
        return new LocalizacaoVenda(latitude.decimalValue(), longitude.decimalValue(),
                precisaoMetros.decimalValue(), capturadaEm);
    }

    @Override
    public String toString() {
        return "LocalizacaoVendaRequest[oculta]";
    }
}
