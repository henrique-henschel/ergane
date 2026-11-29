package br.app.ergane.api.vendas.registro.exception;

import org.springframework.http.HttpStatus;

public class RegistroVendaException extends RuntimeException {

    private final HttpStatus status;
    private final String codigo;
    private final String campo;

    public RegistroVendaException(HttpStatus status, String codigo, String campo, String mensagem) {
        super(mensagem);
        this.status = status;
        this.codigo = codigo;
        this.campo = campo;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCodigo() {
        return codigo;
    }

    public String getCampo() {
        return campo;
    }
}
