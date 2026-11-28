package br.app.ergane.api.identidade.dto;

import br.app.ergane.api.identidade.model.PapelConta;

import java.util.UUID;

public record ContaResumoResponse(UUID contaId, String nome, PapelConta papel) {
}
