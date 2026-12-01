package br.app.ergane.api.compartilhado.security;

import java.security.Principal;
import java.util.UUID;

/**
 * {@code contaAtivaVerificada} indica que o acesso à conta ativa já foi confirmado na mesma
 * consulta que autenticou a requisição; sem ela, o acesso é verificado à parte.
 */
public record UsuarioAutenticado(UUID usuarioId, UUID sessaoId, UUID tokenAcessoId,
                                 UUID contaAtivaId, boolean contaAtivaVerificada) implements Principal {

    public UsuarioAutenticado(UUID usuarioId, UUID sessaoId, UUID tokenAcessoId, UUID contaAtivaId) {
        this(usuarioId, sessaoId, tokenAcessoId, contaAtivaId, false);
    }

    @Override
    public String getName() {
        return usuarioId.toString();
    }
}
