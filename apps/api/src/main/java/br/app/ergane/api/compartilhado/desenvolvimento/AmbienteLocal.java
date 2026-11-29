package br.app.ergane.api.compartilhado.desenvolvimento;

import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

import java.net.URI;
import java.util.Set;

/**
 * Facilidades de desenvolvimento (chaves JWT temporárias, dados de demonstração) só valem com o perfil
 * {@code local} E o banco em localhost. Assim, mesmo um deploy que esqueça de definir o perfil, mas aponte
 * para um banco remoto, nunca ganha chaves geradas nem usuário com senha conhecida.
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
