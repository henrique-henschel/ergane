package br.app.ergane.api.identidade.exception;

public class SenhaConfirmacaoInvalidaException extends RuntimeException {
    public SenhaConfirmacaoInvalidaException() {
        super("Erro! A senha de confirmação está incorreta.");
    }
}
