package br.app.ergane.api.compartilhado.desenvolvimento;

import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

import java.net.URI;
import java.util.Set;

/**
 * A geração de chaves JWT temporárias exige o perfil {@code local} e um banco em localhost.
 */
public final class AmbienteLocal {

    private static final Set<String> HOSTS_LOCAIS = Set.of("localhost", "127.0.0.1", "[::1]", "::1");

    private AmbienteLocal() {
    }

    public static boolean ativo(Environment ambiente) {
        return ambiente.acceptsProfiles(Profiles.of("local"))
                && bancoLocal(ambiente.getProperty("spring.datasource.url"));
    }

    static boolean bancoLocal(String url) {
        if (url == null || !url.startsWith("jdbc:")) {
            return false;
        }
        try {
            String host = URI.create(url.substring("jdbc:".length())).getHost();
            return host != null && HOSTS_LOCAIS.contains(host.toLowerCase());
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

}
