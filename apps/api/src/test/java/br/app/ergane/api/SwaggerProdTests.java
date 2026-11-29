package br.app.ergane.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.env.Environment;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "ergane.swagger.enabled=true",
        "springdoc.api-docs.enabled=true",
        "springdoc.swagger-ui.enabled=true",
        "springdoc.use-management-port=true",
        "springdoc.swagger-ui.use-root-path=true"
})
@AutoConfigureMockMvc
@ActiveProfiles({"local", "staging", "prod"})
class SwaggerProdTests {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private Environment ambiente;

    @Test
    void producaoDesabilitaSpringdocMesmoComFlagsEPerfisContraditorios() throws Exception {
        assertThat(ambiente.getProperty("springdoc.api-docs.enabled", Boolean.class)).isFalse();
        assertThat(ambiente.getProperty("springdoc.swagger-ui.enabled", Boolean.class)).isFalse();
        assertThat(ambiente.getProperty("springdoc.use-management-port", Boolean.class)).isFalse();
        assertThat(ambiente.getProperty("springdoc.swagger-ui.use-root-path", Boolean.class)).isFalse();
        for (String caminho : List.of("/swagger-ui.html", "/swagger-ui/index.html", "/v3/api-docs",
                "/v3/api-docs.yaml", "/v3/api-docs/swagger-config", "/webjars/swagger-ui/swagger-ui-bundle.js")) {
            mvc.perform(get(caminho)).andExpect(status().isNotFound());
        }
        mvc.perform(get("/actuator/health").servletPath("/actuator/health")).andExpect(status().isOk());
    }
}
