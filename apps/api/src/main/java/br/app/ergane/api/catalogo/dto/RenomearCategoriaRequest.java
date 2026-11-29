package br.app.ergane.api.catalogo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** UC07: a versão lida pelo cliente impede sobrescrever uma renomeação mais recente (RT03). */
public record RenomearCategoriaRequest(
    @NotBlank(message = "Erro! O nome é obrigatório.")
    @Size(max = 100, message = "Erro! O nome deve ter no máximo 100 caracteres.")
    String nome,
    @NotNull(message = "Erro! Informe a versão da categoria.")
    Long versao
) {}
