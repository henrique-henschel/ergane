package br.app.ergane.api.identidade.dto;

import java.util.UUID;

public record PerfilResponse(UUID usuarioId, String nome, String email) {
}
