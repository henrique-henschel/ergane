package br.app.ergane.api.compartilhado.exception;

public class OperacaoIdempotenteConflitanteException extends RegraNegocioException {

    public OperacaoIdempotenteConflitanteException() {
        super("Erro! Este identificador de operação já foi usado com outros dados.");
    }
}
