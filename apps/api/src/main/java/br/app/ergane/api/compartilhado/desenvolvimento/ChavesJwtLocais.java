package br.app.ergane.api.compartilhado.desenvolvimento;

import org.apache.commons.logging.Log;
import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.logging.DeferredLogFactory;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.Map;

/**
 * Perfil local sem chaves configuradas: gera um par RSA na memória a cada subida (nada é gravado em disco).
 * Tokens de acesso emitidos antes de um reinício deixam de valer; o refresh token continua válido.
 * Chaves configuradas (ex.: ERGANE_SECURITY_JWT_PRIVATE_KEY) sempre têm prioridade.
 */
public class ChavesJwtLocais implements EnvironmentPostProcessor {

    private static final String PREFIXO = "ergane.security.jwt.";

    private final Log log;

    public ChavesJwtLocais(DeferredLogFactory logs) {
        this.log = logs.getLog(ChavesJwtLocais.class);
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment ambiente, SpringApplication aplicacao) {
        if (!AmbienteLocal.ativo(ambiente)
                || ambiente.containsProperty(PREFIXO + "private-key")
                || ambiente.containsProperty(PREFIXO + "public-key")) {
            return;
        }

        KeyPair chaves = gerarParRsa();
        // addLast: qualquer issuer/audience já configurado continua valendo
        ambiente.getPropertySources().addLast(new MapPropertySource("ergane-chaves-jwt-locais", Map.of(
                PREFIXO + "issuer", "ergane-local",
                PREFIXO + "audience", "ergane-api-local",
                PREFIXO + "private-key", base64Pem("PRIVATE KEY", chaves.getPrivate().getEncoded()),
                PREFIXO + "public-key", base64Pem("PUBLIC KEY", chaves.getPublic().getEncoded())
        )));
        log.info("Perfil local: chaves JWT temporárias geradas para esta execução.");
    }

    private static KeyPair gerarParRsa() {
        try {
            KeyPairGenerator gerador = KeyPairGenerator.getInstance("RSA");
            gerador.initialize(2048);
            return gerador.generateKeyPair();
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("RSA indisponível", ex);
        }
    }

    // Resource "base64:" (Base64ProtocolResolver do Spring Boot) com o PEM lido por RsaKeyConverters
    private static String base64Pem(String tipo, byte[] chave) {
        String conteudo = Base64.getMimeEncoder(64, new byte[]{'\n'}).encodeToString(chave);
        String pem = "-----BEGIN %s-----\n%s\n-----END %s-----\n".formatted(tipo, conteudo, tipo);
        return "base64:" + Base64.getEncoder().encodeToString(pem.getBytes(StandardCharsets.US_ASCII));
    }

}
