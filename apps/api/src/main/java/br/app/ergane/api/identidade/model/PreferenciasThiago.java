package br.app.ergane.api.identidade.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.validation.constraints.NotNull;

@Embeddable
public record PreferenciasThiago(
        @NotNull @Enumerated(EnumType.STRING) @Column(name = "thiago_personalidade", nullable = false, columnDefinition = "text")
        Personalidade personalidade,
        @NotNull @Column(name = "thiago_detalhadas", nullable = false) Boolean detalhadas,
        @NotNull @Column(name = "thiago_tecnica", nullable = false) Boolean tecnica,
        @NotNull @Column(name = "thiago_exemplos", nullable = false) Boolean exemplos,
        @NotNull @Column(name = "thiago_humor", nullable = false) Boolean humor
) {
    public static final PreferenciasThiago PADRAO = new PreferenciasThiago(Personalidade.AMIGAVEL, false, false, true, true);

    public enum Personalidade { AMIGAVEL, PROFISSIONAL, PROFESSOR }
}
