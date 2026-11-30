package br.app.ergane.api.compartilhado.exception;

import br.app.ergane.api.identidade.exception.AutenticacaoIndisponivelException;
import br.app.ergane.api.identidade.exception.FalhaAutenticacaoException;
import br.app.ergane.api.identidade.exception.LoginBloqueadoException;
import br.app.ergane.api.identidade.exception.SenhaConfirmacaoInvalidaException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.validation.method.ParameterErrors;
import org.springframework.validation.method.ParameterValidationResult;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

@RestControllerAdvice
public class TratadorDeErros {

    @ExceptionHandler(FalhaAutenticacaoException.class)
    public ResponseEntity<ProblemDetail> autenticacao(FalhaAutenticacaoException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).cacheControl(CacheControl.noStore())
                .header(HttpHeaders.PRAGMA, "no-cache")
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, ex.getMessage()));
    }

    @ExceptionHandler(SenhaConfirmacaoInvalidaException.class)
    public ResponseEntity<ProblemDetail> senhaConfirmacaoInvalida(SenhaConfirmacaoInvalidaException ex) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, ex.getMessage());
        problema.setProperty("codigo", "SENHA_CONFIRMACAO_INVALIDA");
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).cacheControl(CacheControl.noStore())
                .header(HttpHeaders.PRAGMA, "no-cache").body(problema);
    }

    @ExceptionHandler(LoginBloqueadoException.class)
    public ResponseEntity<ProblemDetail> tentativas(LoginBloqueadoException ex) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).cacheControl(CacheControl.noStore())
                .header(HttpHeaders.PRAGMA, "no-cache")
                .header(HttpHeaders.RETRY_AFTER, Long.toString(ex.getSegundosEspera()))
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, ex.getMessage()));
    }

    @ExceptionHandler(AutenticacaoIndisponivelException.class)
    public ResponseEntity<ProblemDetail> autenticacaoIndisponivel(AutenticacaoIndisponivelException ex) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).cacheControl(CacheControl.noStore())
                .header(HttpHeaders.PRAGMA, "no-cache")
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage()));
    }

    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ProblemDetail naoEncontrado(RecursoNaoEncontradoException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(RegraNegocioException.class)
    public ProblemDetail regraNegocio(RegraNegocioException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(OperacaoIdempotenteConflitanteException.class)
    public ProblemDetail chaveOperacaoEmConflito(OperacaoIdempotenteConflitanteException ex) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problema.setProperty("codigo", "CHAVE_OPERACAO_CONFLITANTE");
        return problema;
    }

    @ExceptionHandler(CampoEmConflitoException.class)
    public ProblemDetail campoEmConflito(CampoEmConflitoException ex) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problema.setProperty("campos", Map.of(ex.getCampo(), ex.getMessage()));
        return problema;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail validacao(MethodArgumentNotValidException ex) {
        Map<String, String> campos = ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(
                        FieldError::getField,
                        FieldError::getDefaultMessage,
                        (primeira, segunda) -> primeira
                ));
        return dadosInvalidos(campos);
    }

    @ExceptionHandler(MissingRequestHeaderException.class)
    public ProblemDetail cabecalhoAusente(MissingRequestHeaderException ex) {
        return dadosInvalidos(Map.of(ex.getHeaderName(), "Erro! Informe o cabeçalho " + ex.getHeaderName() + "."));
    }

    // Restrições em parâmetros do controller (ex.: Idempotency-Key). Quando elas existem, o Spring
    // valida também o @Valid @RequestBody aqui, então os erros do corpo chegam como ParameterErrors.
    @ExceptionHandler(HandlerMethodValidationException.class)
    public ProblemDetail parametroInvalido(HandlerMethodValidationException ex) {
        Map<String, String> campos = new LinkedHashMap<>();
        for (ParameterValidationResult resultado : ex.getParameterValidationResults()) {
            if (resultado instanceof ParameterErrors erros) {
                erros.getFieldErrors().forEach(erro ->
                        campos.putIfAbsent(erro.getField(), erro.getDefaultMessage()));
            } else {
                campos.putIfAbsent(nomeDoParametro(resultado),
                        resultado.getResolvableErrors().getFirst().getDefaultMessage());
            }
        }
        return dadosInvalidos(campos);
    }

    private static String nomeDoParametro(ParameterValidationResult resultado) {
        RequestHeader cabecalho = resultado.getMethodParameter().getParameterAnnotation(RequestHeader.class);
        if (cabecalho != null && !cabecalho.value().isBlank()) {
            return cabecalho.value();
        }
        String nome = resultado.getMethodParameter().getParameterName();
        return nome != null ? nome : "parametro";
    }

    private static ProblemDetail dadosInvalidos(Map<String, String> campos) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST, "Erro! Dados inválidos.");
        problema.setProperty("campos", campos);
        return problema;
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ProblemDetail formatoInvalido() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Erro! Dados inválidos.");
    }

    // Duas gravações simultâneas no mesmo registro versionado (RT03): a segunda não sobrescreve
    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    public ProblemDetail concorrencia() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "Erro! Este registro foi alterado em outro lugar. Atualize e tente de novo.");
    }

    // Última barreira: o índice único do banco barrou algo que passou pelo service
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail integridade(DataIntegrityViolationException ex) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.CONFLICT, "Erro! A operação conflita com dados já existentes.");
    }

}
