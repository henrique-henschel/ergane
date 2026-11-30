package br.app.ergane.api.identidade.dto;

import br.app.ergane.api.identidade.model.PapelConta;

import java.time.ZoneId;
import java.util.UUID;

public record ContaDetalhesResponse(UUID contaId, String nome, PapelConta papel, ZoneId fusoHorario) {
}
