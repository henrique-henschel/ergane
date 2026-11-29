package br.app.ergane.api.compartilhado.security;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.core.io.Resource;

/**
 * Sem estas propriedades a API não sobe. Fora do ambiente local, configure ERGANE_SECURITY_JWT_ISSUER,
 * _AUDIENCE, _PRIVATE_KEY e _PUBLIC_KEY (chaves em "file:..." ou "base64:..."). No perfil local com banco
 * em localhost, um par temporário é gerado automaticamente (ver ChavesJwtLocais).
 */
@ConfigurationProperties(prefix = "ergane.security.jwt")
public record PropriedadesJwt(String issuer, String audience, Resource privateKey, Resource publicKey) {

    public PropriedadesJwt {
        if (issuer == null || issuer.isBlank() || audience == null || audience.isBlank()
                || privateKey == null || publicKey == null) {
            throw new IllegalStateException("Configuração JWT ausente: defina ERGANE_SECURITY_JWT_ISSUER, "
                    + "ERGANE_SECURITY_JWT_AUDIENCE, ERGANE_SECURITY_JWT_PRIVATE_KEY e ERGANE_SECURITY_JWT_PUBLIC_KEY "
                    + "(chaves em file: ou base64:).");
        }
        if (!privateKey.exists() || !publicKey.exists()) {
            throw new IllegalStateException("Configuração JWT inválida: arquivo de chave não encontrado.");
        }
    }

    @Override
    public String toString() {
        return "PropriedadesJwt[configuração protegida]";
    }
}
