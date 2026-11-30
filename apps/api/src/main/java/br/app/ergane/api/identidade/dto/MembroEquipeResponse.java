package br.app.ergane.api.identidade.dto;

import br.app.ergane.api.identidade.model.PapelConta;

import java.util.UUID;

public record MembroEquipeResponse(UUID acessoId, String nome, PapelConta papel, boolean podeRevogar) {
}
