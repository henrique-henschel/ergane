package br.app.ergane.api.vendas.consulta;

import br.app.ergane.api.suporte.CenarioDeAcesso;
import br.app.ergane.api.suporte.ChavesJwtDeTeste;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC11 — rotas de consulta de vendas exigem e usam a conta selecionada na sessão. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class ConsultaVendasRotasTests {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate banco;
    @Autowired
    private PasswordEncoder senhas;
    @Autowired
    private ObjectMapper json;

    private CenarioDeAcesso cenario;

    @BeforeEach
    void preparar() {
        cenario = new CenarioDeAcesso(mvc, banco, senhas, json);
    }

    @Test
    void listaVendasDaContaSelecionada() throws Exception {
        String token = cenario.tokenComContaSelecionada(cenario.usuario("ana"), cenario.conta("Padaria"));

        mvc.perform(get("/api/vendas").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mvc.perform(get("/api/vendas/{id}", UUID.randomUUID()).header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }

    @Test
    void exigeContaSelecionadaEAutenticacao() throws Exception {
        UUID usuario = cenario.usuario("bruno");
        cenario.vincular(usuario, cenario.conta("Mercearia"));
        String tokenSemConta = cenario.login(usuario);

        mvc.perform(get("/api/vendas").header("Authorization", "Bearer " + tokenSemConta))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/vendas")).andExpect(status().isUnauthorized());
    }

}
