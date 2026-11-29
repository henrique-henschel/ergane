package br.app.ergane.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
class SwaggerTests {

    @Autowired
    private MockMvc mvc;

    @Test
    void publicaDocumentacaoLocalSemAbrirRotasProtegidas() throws Exception {
        mvc.perform(get("/swagger-ui.html").servletPath("/swagger-ui.html"))
                .andExpect(status().isFound())
                .andExpect(redirectedUrl("/swagger-ui/index.html"));
        mvc.perform(get("/swagger-ui/index.html").servletPath("/swagger-ui/index.html"))
                .andExpect(status().isOk());
        mvc.perform(get("/v3/api-docs/swagger-config").servletPath("/v3/api-docs/swagger-config"))
                .andExpect(status().isOk());
        mvc.perform(get("/v3/api-docs").servletPath("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
                .andExpect(jsonPath("$.security[0].bearerAuth").isArray())
                .andExpect(jsonPath("$.paths['/api/sessoes'].post.security").isEmpty())
                .andExpect(jsonPath("$.paths['/api/sessoes'].post.responses['201']").exists())
                .andExpect(jsonPath("$.paths['/api/categorias'].get").exists());
        mvc.perform(get("/api/categorias").servletPath("/api/categorias"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void restringeDocumentacaoLocalAoLoopback() throws Exception {
        mvc.perform(get("/v3/api-docs").with(requisicao -> {
                    requisicao.setRemoteAddr("192.0.2.10");
                    return requisicao;
                }))
                .andExpect(status().isNotFound());
    }
}
