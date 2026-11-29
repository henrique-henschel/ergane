package br.app.ergane.api.catalogo;

import br.app.ergane.api.suporte.ChavesJwtDeTeste;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC03 — Cadastrar produto. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class CadastroProdutoTests {

    private static final String SENHA = "senha-de-teste";
    private static final String PRODUTOS = "/api/produtos";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate banco;
    @Autowired
    private PasswordEncoder senhas;
    @Autowired
    private ObjectMapper json;
    @Autowired
    private EntityManager entidades;

    private UUID usuarioId;
    private UUID contaId;
    private String token;

    @BeforeEach
    void prepararContaSelecionada() throws Exception {
        usuarioId = usuario("ana");
        contaId = conta("Padaria");
        vincular(usuarioId, contaId);
        token = login(usuarioId);
        selecionar(token, contaId);
    }

    @Test
    void cadastraSomenteComNomeEPrecoSemExigirOpcionais() throws Exception {
        String corpo = cadastrar(token, novaChave(), """
                {"nome":"  Pão francês ","precoVenda":0.5}
                """)
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", org.hamcrest.Matchers.startsWith(PRODUTOS + "/")))
                .andExpect(jsonPath("$.nome").value("Pão francês"))
                .andExpect(jsonPath("$.precoVenda").value(0.5))
                .andExpect(jsonPath("$.diferenciador").value(nullValue()))
                .andExpect(jsonPath("$.descricao").value(nullValue()))
                .andExpect(jsonPath("$.custoUnitario").value(nullValue()))
                .andExpect(jsonPath("$.categoriaId").value(nullValue()))
                .andExpect(jsonPath("$.validade").value(nullValue()))
                .andExpect(jsonPath("$.arquivadoEm").value(nullValue()))
                .andExpect(jsonPath("$.versao").value(0))
                .andReturn().getResponse().getContentAsString();
        UUID id = UUID.fromString(json.readTree(corpo).get("id").stringValue());

        assertThat(noBanco("SELECT criado_por_id FROM produtos WHERE id = ?", UUID.class, id))
                .isEqualTo(usuarioId);
        assertThat(noBanco("SELECT conta_id FROM produtos WHERE id = ?", UUID.class, id))
                .isEqualTo(contaId);
        consultar(token, id).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id.toString()));
    }

    @Test
    void preservaCustoAusenteDiferenteDeCustoZero() throws Exception {
        UUID semCusto = idDe(cadastrar(token, novaChave(), """
                {"nome":"Brigadeiro","precoVenda":3.50}
                """).andExpect(status().isCreated()));
        UUID custoZero = idDe(cadastrar(token, novaChave(), """
                {"nome":"Brinde","precoVenda":0,"custoUnitario":0}
                """).andExpect(status().isCreated())
                .andExpect(jsonPath("$.custoUnitario").value(0)));

        assertThat(noBanco("SELECT custo_unitario FROM produtos WHERE id = ?", BigDecimal.class,
                semCusto)).isNull();
        assertThat(noBanco("SELECT custo_unitario FROM produtos WHERE id = ?", BigDecimal.class,
                custoZero)).isEqualByComparingTo("0.00");
    }

    @Test
    void aceitaNomesIguaisSomenteComDiferenciadoresDistintos() throws Exception {
        UUID camisetaP = idDe(cadastrar(token, novaChave(), """
                {"nome":"Camiseta","diferenciador":"P","precoVenda":40}
                """).andExpect(status().isCreated()));
        UUID camisetaG = idDe(cadastrar(token, novaChave(), """
                {"nome":"Camiseta","diferenciador":"G","precoVenda":45}
                """).andExpect(status().isCreated()));
        assertThat(camisetaP).isNotEqualTo(camisetaG);

        cadastrar(token, novaChave(), """
                {"nome":" camiseta ","diferenciador":"p","precoVenda":40}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.campos.diferenciador").isString());

        cadastrar(token, novaChave(), """
                {"nome":"Bolo","precoVenda":30}
                """).andExpect(status().isCreated());
        cadastrar(token, novaChave(), """
                {"nome":"BOLO","diferenciador":"   ","precoVenda":30}
                """)
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.campos.diferenciador").isString());
    }

    @Test
    void associaSomenteCategoriaDaPropriaConta() throws Exception {
        UUID paes = categoria(contaId, "Pães");
        UUID outraConta = conta("Mercearia");
        UUID cereais = categoria(outraConta, "Cereais");

        cadastrar(token, novaChave(), """
                {"nome":"Baguete","precoVenda":9.9,"categoriaId":"%s"}
                """.formatted(paes))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.categoriaId").value(paes.toString()));

        String alheia = cadastrar(token, novaChave(), """
                {"nome":"Aveia","precoVenda":12,"categoriaId":"%s"}
                """.formatted(cereais))
                .andExpect(status().isNotFound())
                .andReturn().getResponse().getContentAsString();
        String inexistente = cadastrar(token, novaChave(), """
                {"nome":"Aveia","precoVenda":12,"categoriaId":"%s"}
                """.formatted(UUID.randomUUID()))
                .andExpect(status().isNotFound())
                .andReturn().getResponse().getContentAsString();

        assertThat(json.readTree(alheia).get("detail")).isEqualTo(json.readTree(inexistente).get("detail"));
        assertThat(noBanco("SELECT count(*) FROM produtos WHERE conta_id = ?", Integer.class,
                contaId)).isEqualTo(1);
    }

    @Test
    void rejeitaDadosInvalidosIndicandoOCampo() throws Exception {
        cadastrar(token, novaChave(), """
                {"nome":"   ","precoVenda":5}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.nome").isString());
        cadastrar(token, novaChave(), """
                {"nome":"%s","precoVenda":5}
                """.formatted("x".repeat(101)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.nome").isString());
        cadastrar(token, novaChave(), """
                {"nome":"Suco"}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.precoVenda").isString());
        cadastrar(token, novaChave(), """
                {"nome":"Suco","precoVenda":-1}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.precoVenda").isString());
        cadastrar(token, novaChave(), """
                {"nome":"Suco","precoVenda":4.505}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.precoVenda").isString());
        cadastrar(token, novaChave(), """
                {"nome":"Suco","precoVenda":4,"custoUnitario":-0.01}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.custoUnitario").isString());

        assertThat(noBanco("SELECT count(*) FROM produtos WHERE conta_id = ?", Integer.class,
                contaId)).isZero();
    }

    @Test
    void repeticaoComMesmaChaveTemEfeitoUnico() throws Exception {
        String chave = novaChave();
        String corpo = """
                {"nome":"Coxinha","precoVenda":6}
                """;
        UUID primeiro = idDe(cadastrar(token, chave, corpo).andExpect(status().isCreated()));
        UUID repetido = idDe(cadastrar(token, chave, corpo).andExpect(status().isCreated()));

        assertThat(repetido).isEqualTo(primeiro);
        assertThat(noBanco("SELECT count(*) FROM produtos WHERE conta_id = ?", Integer.class,
                contaId)).isEqualTo(1);

        cadastrar(token, chave, """
                {"nome":"Coxinha","precoVenda":7}
                """).andExpect(status().isConflict());

        mvc.perform(post(PRODUTOS).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos['Idempotency-Key']").isString());
        cadastrar(token, "   ", corpo)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos['Idempotency-Key']").isString());
    }

    @Test
    void isolaProdutosPorConta() throws Exception {
        UUID id = idDe(cadastrar(token, novaChave(), """
                {"nome":"Café","precoVenda":5}
                """).andExpect(status().isCreated()));

        UUID bruno = usuario("bruno");
        UUID cafeteria = conta("Cafeteria");
        vincular(bruno, cafeteria);
        String tokenBruno = login(bruno);
        selecionar(tokenBruno, cafeteria);

        consultar(tokenBruno, id).andExpect(status().isNotFound());
        cadastrar(tokenBruno, novaChave(), """
                {"nome":"Café","precoVenda":5}
                """).andExpect(status().isCreated());

        mvc.perform(get(PRODUTOS + "/{id}", id)).andExpect(status().isUnauthorized());

        UUID carla = usuario("carla");
        vincular(carla, cafeteria);
        String tokenSemConta = login(carla);
        cadastrar(tokenSemConta, novaChave(), """
                {"nome":"Chá","precoVenda":4}
                """).andExpect(status().isConflict());
    }

    @Test
    void naoExcluiCategoriaComProdutosAtivosOuArquivados() throws Exception {
        UUID doces = categoria(contaId, "Doces");
        UUID salgados = categoria(contaId, "Salgados");
        cadastrar(token, novaChave(), """
                {"nome":"Beijinho","precoVenda":3.5,"categoriaId":"%s"}
                """.formatted(doces)).andExpect(status().isCreated());
        UUID esfiha = idDe(cadastrar(token, novaChave(), """
                {"nome":"Esfiha","precoVenda":6,"categoriaId":"%s"}
                """.formatted(salgados)).andExpect(status().isCreated()));
        entidades.flush();
        assertThat(banco.update("UPDATE produtos SET arquivado_em = now() WHERE id = ?", esfiha)).isEqualTo(1);

        excluirCategoria(doces).andExpect(status().isConflict());
        excluirCategoria(salgados).andExpect(status().isConflict());
        excluirCategoria(categoria(contaId, "Vazia")).andExpect(status().isNoContent());
    }

    private ResultActions cadastrar(String token, String chave, String corpo) throws Exception {
        return mvc.perform(post(PRODUTOS).header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", chave)
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo));
    }

    private ResultActions consultar(String token, UUID id) throws Exception {
        return mvc.perform(get(PRODUTOS + "/{id}", id).header("Authorization", "Bearer " + token));
    }

    private ResultActions excluirCategoria(UUID id) throws Exception {
        return mvc.perform(delete("/api/categorias/{id}", id).header("Authorization", "Bearer " + token));
    }

    private UUID idDe(ResultActions resposta) throws Exception {
        String corpo = resposta.andReturn().getResponse().getContentAsString();
        return UUID.fromString(json.readTree(corpo).get("id").stringValue());
    }

    // As requisições compartilham a transação do teste: grava o pendente antes de ler via JDBC
    private <T> T noBanco(String sql, Class<T> tipo, Object... argumentos) {
        entidades.flush();
        return banco.queryForObject(sql, tipo, argumentos);
    }

    private static String novaChave() {
        return UUID.randomUUID().toString();
    }

    private UUID usuario(String nome) {
        UUID id = UUID.randomUUID();
        banco.update("INSERT INTO usuarios (id, nome, email, senha_hash) VALUES (?, ?, ?, ?)",
                id, nome, email(id), senhas.encode(SENHA));
        return id;
    }

    private static String email(UUID usuarioId) {
        return "produto-" + usuarioId + "@example.test";
    }

    private UUID conta(String nome) {
        UUID id = UUID.randomUUID();
        banco.update("INSERT INTO contas (id, nome) VALUES (?, ?)", id, nome);
        return id;
    }

    private void vincular(UUID usuarioId, UUID contaId) {
        banco.update("INSERT INTO acessos_negocio (id, usuario_id, conta_id, papel) VALUES (?, ?, ?, ?)",
                UUID.randomUUID(), usuarioId, contaId, "FUNCIONARIO");
    }

    private UUID categoria(UUID contaId, String nome) {
        UUID id = UUID.randomUUID();
        banco.update("INSERT INTO categorias (id, conta_id, nome) VALUES (?, ?, ?)", id, contaId, nome);
        return id;
    }

    private String login(UUID usuarioId) throws Exception {
        String corpo = mvc.perform(post("/api/sessoes").servletPath("/api/sessoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","senha":"%s"}
                                """.formatted(email(usuarioId), SENHA)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(corpo).get("accessToken").stringValue();
    }

    private void selecionar(String token, UUID contaId) throws Exception {
        mvc.perform(put("/api/sessoes/atual/conta").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"contaId":"%s"}
                                """.formatted(contaId)))
                .andExpect(status().isOk());
    }
}
