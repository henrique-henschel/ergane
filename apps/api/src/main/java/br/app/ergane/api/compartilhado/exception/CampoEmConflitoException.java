package br.app.ergane.api.compartilhado.exception;

/** Regra de negócio violada por um campo específico, para o formulário destacá-lo. */
public class CampoEmConflitoException extends RegraNegocioException {

    private final String campo;

    public CampoEmConflitoException(String campo, String mensagem) {
        super(mensagem);
        this.campo = campo;
    }

    public String getCampo() {
        return campo;
    }

}
