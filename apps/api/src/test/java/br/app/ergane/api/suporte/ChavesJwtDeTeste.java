package br.app.ergane.api.suporte;

import br.app.ergane.api.compartilhado.security.PropriedadesJwt;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.core.io.ByteArrayResource;

import java.nio.charset.StandardCharsets;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;

/** Par de chaves RSA gerado por execução, para emitir e validar tokens nos testes de integração. */
@TestConfiguration(proxyBeanMethods = false)
public class ChavesJwtDeTeste {

    @Bean
    @Primary
    PropriedadesJwt propriedadesJwtDeTeste() throws NoSuchAlgorithmException {
        KeyPairGenerator gerador = KeyPairGenerator.getInstance("RSA");
        gerador.initialize(2048);
        var chaves = gerador.generateKeyPair();
        return new PropriedadesJwt("ergane-teste", "ergane-api-teste",
                pem("PRIVATE KEY", chaves.getPrivate().getEncoded()),
                pem("PUBLIC KEY", chaves.getPublic().getEncoded()));
    }

    private ByteArrayResource pem(String tipo, byte[] chave) {
        String dados = Base64.getMimeEncoder(64, new byte[]{'\n'}).encodeToString(chave);
        String texto = "-----BEGIN %s-----\n%s\n-----END %s-----\n".formatted(tipo, dados, tipo);
        return new ByteArrayResource(texto.getBytes(StandardCharsets.US_ASCII));
    }
}
