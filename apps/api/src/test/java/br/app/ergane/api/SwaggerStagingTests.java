package br.app.ergane.api;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springdoc.core.properties.SwaggerUiConfigProperties;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "ergane.swagger.enabled=true")
@AutoConfigureMockMvc
// O perfil local fornece chaves RSA efêmeras para o JWT durante o teste.
@ActiveProfiles({"local", "staging"})
class SwaggerStagingTests {

    private static final String DESAFIO_BASIC = "Basic realm=\"Ergane Swagger\"";
    private static final String DOCUMENTO = "/v3/api-docs";
    private static final String SENHA_ANA = "senha-ficticia-ana";
    private static final String SENHA_BIA = "ç".repeat(36);
    private static final String BASIC_ANA = codificar("ana", SENHA_ANA);
    private static final String BASIC_BIA = codificar("bia", SENHA_BIA);

    @TempDir
    static Path temporario;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JsonMapper json;

    @Autowired
    private SwaggerUiConfigProperties swaggerUi;

    @DynamicPropertySource
    static void cadastrarUsuariosTecnicos(DynamicPropertyRegistry propriedades) throws IOException {
        var bcrypt = new BCryptPasswordEncoder(12);
        Path segredo = Files.writeString(temporario.resolve("usuarios.json"), """
                {"users":[{"username":"ana","passwordHash":"%s"},{"username":"bia","passwordHash":"%s"}]}
                """.formatted(bcrypt.encode(SENHA_ANA), bcrypt.encode(SENHA_BIA)));
        propriedades.add("ergane.swagger.users-file", segredo::toString);
    }

    @Test
    void exigeBasicParaDocumentosRedirecionamentoERecursos() throws Exception {
        var caminhos = List.of("/swagger-ui.html", "/swagger-ui/index.html", "/swagger-ui/swagger-ui-bundle.js",
                "/swagger-ui/oauth2-redirect.html", DOCUMENTO, "/v3/api-docs/swagger-config",
                "/v3/api-docs/exemplo", "/v3/api-docs.yaml", "/v3/api-docs.yaml/exemplo",
                "/webjars/swagger-ui/swagger-ui-bundle.js", webjarSwagger());
        for (String caminho : caminhos) {
            mvc.perform(get(caminho)).andExpect(status().isUnauthorized())
                    .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, startsWith(DESAFIO_BASIC)));
            mvc.perform(head(caminho)).andExpect(status().isUnauthorized())
                    .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, startsWith(DESAFIO_BASIC)));
        }
    }

    @Test
    void aceitaCredenciaisIndividuaisSemCriarSessao() throws Exception {
        mvc.perform(get("/swagger-ui.html").headers(basic(BASIC_ANA)))
                .andExpect(status().isFound())
                .andExpect(redirectedUrl("/swagger-ui/index.html"));
        mvc.perform(get("/swagger-ui/index.html").headers(basic(BASIC_ANA)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")));
        mvc.perform(get(webjarSwagger()).headers(basic(BASIC_BIA)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")));
        mvc.perform(get("/swagger-ui/swagger-ui-bundle.js").headers(basic(BASIC_BIA)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")));
        mvc.perform(get("/v3/api-docs/swagger-config").headers(basic(BASIC_BIA))).andExpect(status().isOk());
        mvc.perform(get("/v3/api-docs.yaml").headers(basic(BASIC_BIA))).andExpect(status().isOk());
        var resposta = mvc.perform(get(DOCUMENTO).headers(basic(BASIC_ANA)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
                .andExpect(jsonPath("$.servers[0].url").value("/"))
                .andReturn();
        assertThat(resposta.getRequest().getSession(false)).isNull();
        mvc.perform(get(DOCUMENTO)).andExpect(status().isUnauthorized());
    }

    @Test
    void rejeitaCredenciaisIncorretasSemRevelarSeUsuarioExiste() throws Exception {
        var incorreta = mvc.perform(get(DOCUMENTO)
                        .headers(basic(codificar("ana", SENHA_BIA))))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, startsWith(DESAFIO_BASIC)))
                .andReturn().getResponse();
        for (String credencial : List.of(codificar("inexistente", SENHA_BIA), codificar("bia", SENHA_BIA + "x"))) {
            mvc.perform(get(DOCUMENTO).headers(basic(credencial)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE,
                            incorreta.getHeader(HttpHeaders.WWW_AUTHENTICATE)))
                    .andExpect(resultado -> assertThat(resultado.getResponse().getContentAsString())
                            .isEqualTo(incorreta.getContentAsString()));
        }
    }

    @Test
    @Transactional
    void preservaCadastroLoginRenovacaoEJwtIndependentesDoBasic() throws Exception {
        String email = "swagger-" + UUID.randomUUID() + "@example.test";
        String senha = "senha-comercial-ficticia";
        mvc.perform(post("/api/cadastros").servletPath("/api/cadastros").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Teste","email":"%s","senha":"%s","nomeConta":"Loja de teste"}
                                """.formatted(email, senha)))
                .andExpect(status().isCreated());
        var login = mvc.perform(post("/api/sessoes").servletPath("/api/sessoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","senha":"%s"}
                                """.formatted(email, senha)))
                .andExpect(status().isCreated())
                .andReturn().getResponse();
        var sessao = json.readTree(login.getContentAsString());
        var renovacao = mvc.perform(post("/api/sessoes/renovacoes").servletPath("/api/sessoes/renovacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"refreshToken":"%s"}
                                """.formatted(sessao.get("refreshToken").asString())))
                .andExpect(status().isOk())
                .andReturn().getResponse();
        String jwt = json.readTree(renovacao.getContentAsString()).get("accessToken").asString();
        mvc.perform(get("/api/contas").header(HttpHeaders.AUTHORIZATION, "Bearer " + jwt))
                .andExpect(status().isOk());
        mvc.perform(get("/api/contas").headers(basic(BASIC_ANA))).andExpect(status().isUnauthorized());
        mvc.perform(get(DOCUMENTO).header(HttpHeaders.AUTHORIZATION, "Bearer " + jwt))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, startsWith(DESAFIO_BASIC)));
    }

    @Test
    void permiteSondasDeSaudeSemBasic() throws Exception {
        for (String caminho : List.of("/actuator/health", "/actuator/health/liveness", "/actuator/health/readiness")) {
            mvc.perform(get(caminho).servletPath(caminho)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("UP"));
        }
    }

    private static HttpHeaders basic(String credencialCodificada) {
        var headers = new HttpHeaders();
        headers.setBasicAuth(credencialCodificada);
        return headers;
    }

    private String webjarSwagger() {
        return "/webjars/swagger-ui/%s/swagger-ui-bundle.js".formatted(swaggerUi.getVersion());
    }

    private static String codificar(String usuario, String senha) {
        return HttpHeaders.encodeBasicAuth(usuario, senha, StandardCharsets.UTF_8);
    }
}
