package br.app.ergane.api.suporte;

import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Prepara usuários, contas e sessões reais para testes de rotas protegidas
 * (login por POST /api/sessoes e seleção por PUT /api/sessoes/atual/conta).
 */
public class CenarioDeAcesso {

    public static final String SENHA = "senha-de-teste";

    private final MockMvc mvc;
    private final JdbcTemplate banco;
    private final PasswordEncoder senhas;
    private final ObjectMapper json;

    public CenarioDeAcesso(MockMvc mvc, JdbcTemplate banco, PasswordEncoder senhas, ObjectMapper json) {
        this.mvc = mvc;
        this.banco = banco;
        this.senhas = senhas;
        this.json = json;
    }

    public UUID usuario(String nome) {
        UUID id = UUID.randomUUID();
        banco.update("INSERT INTO usuarios (id, nome, email, senha_hash) VALUES (?, ?, ?, ?)",
                id, nome, email(id), senhas.encode(SENHA));
        return id;
    }

    public UUID conta(String nome) {
        UUID id = UUID.randomUUID();
        banco.update("INSERT INTO contas (id, nome) VALUES (?, ?)", id, nome);
        return id;
    }

    public void vincular(UUID usuarioId, UUID contaId) {
        banco.update("INSERT INTO acessos_negocio (id, usuario_id, conta_id, papel) VALUES (?, ?, ?, ?)",
                UUID.randomUUID(), usuarioId, contaId, "FUNCIONARIO");
    }

    public UUID categoria(UUID contaId, String nome) {
        UUID id = UUID.randomUUID();
        banco.update("INSERT INTO categorias (id, conta_id, nome) VALUES (?, ?, ?)", id, contaId, nome);
        return id;
    }

    public String login(UUID usuarioId) throws Exception {
        String corpo = mvc.perform(post("/api/sessoes").servletPath("/api/sessoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","senha":"%s"}
                                """.formatted(email(usuarioId), SENHA)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(corpo).get("accessToken").stringValue();
    }

    public void selecionar(String token, UUID contaId) throws Exception {
        mvc.perform(put("/api/sessoes/atual/conta").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"contaId":"%s"}
                                """.formatted(contaId)))
                .andExpect(status().isOk());
    }

    /** Vincula o usuário à conta, faz login e seleciona a conta na sessão; devolve o token. */
    public String tokenComContaSelecionada(UUID usuarioId, UUID contaId) throws Exception {
        vincular(usuarioId, contaId);
        String token = login(usuarioId);
        selecionar(token, contaId);
        return token;
    }

    private static String email(UUID usuarioId) {
        return "teste-" + usuarioId + "@example.test";
    }

}
