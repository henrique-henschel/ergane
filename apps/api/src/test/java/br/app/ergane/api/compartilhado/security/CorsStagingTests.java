package br.app.ergane.api.compartilhado.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.containsStringIgnoringCase;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
// O perfil local fornece chaves RSA efêmeras para o JWT; o staging define as origens CORS (padrão: Expo Web).
@ActiveProfiles({"local", "staging"})
class CorsStagingTests {

    private static final String EXPO_WEB = "http://localhost:8081";
    private static final String SESSOES = "/api/sessoes";

    @Autowired
    private MockMvc mvc;

    @Test
    void preflightDeSessoesDaOrigemPermitidaEhRespondidoAntesDaAutenticacao() throws Exception {
        mvc.perform(preflight(EXPO_WEB))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, EXPO_WEB))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS, containsString("POST")))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS, containsStringIgnoringCase("content-type")))
                .andExpect(header().doesNotExist(HttpHeaders.WWW_AUTHENTICATE));
    }

    @Test
    void preflightDeSessoesDeOrigemNaoPermitidaEhRecusado() throws Exception {
        for (String origem : new String[]{"https://malicioso.example", "http://localhost:3000"}) {
            mvc.perform(preflight(origem))
                    .andExpect(status().isForbidden())
                    .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
        }
    }

    @Test
    void requisicaoRealDeOrigemNaoPermitidaEhRecusada() throws Exception {
        mvc.perform(post(SESSOES).servletPath(SESSOES).header(HttpHeaders.ORIGIN, "https://malicioso.example")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    @Test
    void origemPermitidaNaoDispensaJwtNasRotasProtegidas() throws Exception {
        mvc.perform(get("/api/contas").header(HttpHeaders.ORIGIN, EXPO_WEB))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, EXPO_WEB));
    }

    private static MockHttpServletRequestBuilder preflight(String origem) {
        return options(SESSOES).servletPath(SESSOES)
                .header(HttpHeaders.ORIGIN, origem)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "content-type");
    }
}
