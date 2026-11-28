package br.app.ergane.api.compartilhado.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

/**
 * Quando o fato aconteceu, segundo quem registrou. Data conhecida sem horário
 * permanece sem horário: não vira meia-noite fictícia (RT02).
 */
@Embeddable
public record Ocorrencia(
        @Column(name = "ocorrencia_data", nullable = false)
        LocalDate data,
        @Column(name = "ocorrencia_hora", nullable = true)
        LocalTime hora,
        @Column(name = "ocorrencia_fuso", nullable = true, length = 64)
        ZoneId fuso
) {
}
