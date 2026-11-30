package br.app.ergane.api.identidade.dto;

import jakarta.validation.constraints.NotBlank;
import org.hibernate.validator.constraints.CodePointLength;

public record AlterarNomeRequest(
        @NotBlank(message = "Erro! O nome é obrigatório.")
        @CodePointLength(max = 100, message = "Erro! O nome deve ter no máximo 100 caracteres.")
        String nome
) {
    public AlterarNomeRequest {
        nome = nome == null ? null : nome.strip();
    }
}
