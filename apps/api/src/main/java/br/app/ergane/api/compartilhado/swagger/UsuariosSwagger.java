package br.app.ergane.api.compartilhado.swagger;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import tools.jackson.core.JacksonException;
import tools.jackson.core.StreamReadFeature;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.cfg.CoercionAction;
import tools.jackson.databind.cfg.CoercionInputShape;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.type.LogicalType;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.regex.Pattern;

final class UsuariosSwagger {

    private static final int CUSTO_BCRYPT = 12;
    private static final int LIMITE_BYTES_BCRYPT = 72;
    private static final Pattern USERNAME = Pattern.compile("[a-z0-9][a-z0-9._-]{0,63}");
    // Os últimos caracteres do salt e do digest têm bits de preenchimento na codificação BCrypt.
    private static final Pattern HASH = Pattern.compile(
            "\\$2[aby]\\$" + CUSTO_BCRYPT + "\\$[./A-Za-z0-9]{21}[.Oeu][./A-Za-z0-9]{30}[.CGKOSWaeimquy26]");

    private UsuariosSwagger() {
    }

    static AuthenticationManager carregar(String arquivo) {
        ArquivoUsuarios configuracao = lerArquivo(arquivo);
        if (configuracao == null || configuracao.users() == null || configuracao.users().isEmpty()) {
            throw new IllegalStateException("O Swagger ativo em staging exige usuários técnicos configurados.");
        }

        var usuarios = new InMemoryUserDetailsManager();
        var nomes = new HashSet<String>();
        for (Usuario usuario : configuracao.users()) {
            if (usuario == null || usuario.username() == null || !USERNAME.matcher(usuario.username()).matches()
                    || usuario.passwordHash() == null || !HASH.matcher(usuario.passwordHash()).matches()
                    || !nomes.add(usuario.username())) {
                throw new IllegalStateException("Usuário ou hash BCrypt inválido ou nome duplicado no segredo do Swagger.");
            }
            usuarios.createUser(User.withUsername(usuario.username())
                    .password(usuario.passwordHash())
                    .authorities("SWAGGER")
                    .build());
        }

        // O hash usado pelo Spring para usuários inexistentes tem o mesmo custo dos hashes da equipe.
        var provider = new DaoAuthenticationProvider(usuarios);
        provider.setPasswordEncoder(new BCryptPasswordEncoder(CUSTO_BCRYPT) {
            @Override
            protected boolean matchesNonNull(String senha, String hash) {
                // A verificação padrão aceita truncamento por compatibilidade com hashes antigos.
                return senha.getBytes(StandardCharsets.UTF_8).length <= LIMITE_BYTES_BCRYPT
                        && super.matchesNonNull(senha, hash);
            }
        });
        return new ProviderManager(provider);
    }

    private static ArquivoUsuarios lerArquivo(String arquivo) {
        var json = JsonMapper.builder()
                .enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
                .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
                .withCoercionConfig(LogicalType.Textual, texto -> texto
                        .setCoercion(CoercionInputShape.Integer, CoercionAction.Fail)
                        .setCoercion(CoercionInputShape.Float, CoercionAction.Fail)
                        .setCoercion(CoercionInputShape.Boolean, CoercionAction.Fail))
                .build();
        try (var entrada = Files.newInputStream(Path.of(arquivo))) {
            return json.readValue(entrada, ArquivoUsuarios.class);
        } catch (IOException | JacksonException | IllegalArgumentException ex) {
            // As exceções de leitura ou parsing podem conter trechos do segredo e o caminho do arquivo.
            throw new IllegalStateException("O segredo de usuários do Swagger está ausente, ilegível ou inválido.");
        }
    }

    private record ArquivoUsuarios(List<Usuario> users) {
    }

    private record Usuario(String username, String passwordHash) {
    }
}
