package br.app.ergane.api.identidade.repository;

import br.app.ergane.api.identidade.model.Sessao;

/**
 * Sessão com o estado do usuário e o acesso à conta ativa, lidos em uma única consulta
 * para autenticar cada requisição.
 */
public record SessaoParaValidacao(Sessao sessao, Boolean usuarioAtivo, Boolean acessoContaAtiva) {
}
