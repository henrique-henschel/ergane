package br.app.ergane.api.catalogo;

import br.app.ergane.api.suporte.CenarioDeAcesso;
import br.app.ergane.api.suporte.ChavesJwtDeTeste;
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
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC07 — Gerenciar categorias de produtos. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class CategoriasTests {

    private static final String CATEGORIAS = "/api/categorias";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate banco;
    @Autowired
    private PasswordEncoder senhas;
    @Autowired
    private ObjectMapper json;

    private CenarioDeAcesso cenario;
    private UUID usuarioId;
    private UUID contaId;
    private String token;

    @BeforeEach
    void prepararContaSelecionada() throws Exception {
        cenario = new CenarioDeAcesso(mvc, banco, senhas, json);
        usuarioId = cenario.usuario("ana");
        contaId = cenario.conta("Padaria");
        token = cenario.tokenComContaSelecionada(usuarioId, contaId);
    }

    @Test
    void criaComNomeLimpoEVersaoInicial() throws Exception {
        criar("  Salgados ")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nome").value("Salgados"))
                .andExpect(jsonPath("$.versao").value(0))
                .andExpect(jsonPath("$.quantidadeProdutos").value(0));
    }

    @Test
    void rejeitaNomeVazioLongoOuRepetidoIndicandoOCampo() throws Exception {
        criar("   ").andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.nome").isString());
        criar("x".repeat(101)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.nome").isString());

        criar("Doces").andExpect(status().isCreated());
        criar(" DOCES ").andExpect(status().isConflict()).andExpect(jsonPath("$.campos.nome").isString());
    }

    @Test
    void listaPorNomeComQuantidadeDeProdutosAtivos() throws Exception {
        UUID salgados = cenario.categoria(contaId, "Salgados");
        UUID bebidas = cenario.categoria(contaId, "Bebidas");
        produto(salgados, "Coxinha");
        produto(salgados, "Esfiha");
        UUID arquivado = produto(salgados, "Kibe");
        banco.update("UPDATE produtos SET arquivado_em = now() WHERE id = ?", arquivado);
        produto(null, "Água");

        listar()
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].nome", contains("Bebidas", "Salgados")))
                .andExpect(jsonPath("$[0].quantidadeProdutos").value(0))
                .andExpect(jsonPath("$[1].quantidadeProdutos").value(2));
        consultar(bebidas).andExpect(jsonPath("$.quantidadeProdutos").value(0));
    }

    @Test
    void renomeiaMantendoVinculosEIncrementaVersao() throws Exception {
        UUID doces = cenario.categoria(contaId, "Doces");
        UUID brigadeiro = produto(doces, "Brigadeiro");

        renomear(doces, "Docinhos", 0)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Docinhos"))
                .andExpect(jsonPath("$.versao").value(1))
                .andExpect(jsonPath("$.quantidadeProdutos").value(1));

        assertThat(banco.queryForObject("SELECT categoria_id FROM produtos WHERE id = ?", UUID.class, brigadeiro))
                .isEqualTo(doces);
        mvc.perform(get("/api/produtos").param("categoriaId", doces.toString())
                        .header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.registros[0].id").value(brigadeiro.toString()));
    }

    @Test
    void renomearComVersaoDesatualizadaNaoSobrescreve() throws Exception {
        UUID doces = cenario.categoria(contaId, "Doces");
        renomear(doces, "Docinhos", 0).andExpect(status().isOk());

        renomear(doces, "Sobremesas", 0).andExpect(status().isConflict());
        consultar(doces).andExpect(jsonPath("$.nome").value("Docinhos"));
    }

    @Test
    void renomearParaNomeDeOutraCategoriaIndicaOCampo() throws Exception {
        cenario.categoria(contaId, "Doces");
        UUID bebidas = cenario.categoria(contaId, "Bebidas");

        renomear(bebidas, "doces", 0).andExpect(status().isConflict()).andExpect(jsonPath("$.campos.nome").isString());
        renomear(bebidas, "BEBIDAS", 0).andExpect(status().isOk()).andExpect(jsonPath("$.nome").value("BEBIDAS"));
        renomear(bebidas, "Sucos", null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.versao").isString());
    }

    @Test
    void excluiSomenteCategoriaSemProdutos() throws Exception {
        UUID vazia = cenario.categoria(contaId, "Vazia");
        UUID emUso = cenario.categoria(contaId, "Em uso");
        UUID soArquivados = cenario.categoria(contaId, "Só arquivados");
        UUID produto = produto(emUso, "Pão");
        UUID arquivado = produto(soArquivados, "Sonho");
        banco.update("UPDATE produtos SET arquivado_em = now() WHERE id = ?", arquivado);

        excluir(emUso).andExpect(status().isConflict());
        excluir(soArquivados).andExpect(status().isConflict());
        excluir(vazia).andExpect(status().isNoContent());

        consultar(vazia).andExpect(status().isNotFound());
        assertThat(banco.queryForObject("SELECT categoria_id FROM produtos WHERE id = ?", UUID.class, produto))
                .isEqualTo(emUso);
    }

    @Test
    void isolaCategoriasPorConta() throws Exception {
        UUID outraConta = cenario.conta("Mercearia");
        UUID alheia = cenario.categoria(outraConta, "Cereais");
        cenario.categoria(contaId, "Pães");

        listar().andExpect(jsonPath("$[*].nome", contains("Pães")));
        consultar(alheia).andExpect(status().isNotFound());
        renomear(alheia, "Grãos", 0).andExpect(status().isNotFound());
        excluir(alheia).andExpect(status().isNotFound());
        assertThat(banco.queryForObject("SELECT nome FROM categorias WHERE id = ?", String.class, alheia))
                .isEqualTo("Cereais");

        criar("Cereais").andExpect(status().isCreated());
        mvc.perform(get(CATEGORIAS)).andExpect(status().isUnauthorized());
    }

    private UUID produto(UUID categoriaId, String nome) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, categoria_id, nome, preco_venda, criado_por_id)
                VALUES (?, ?, ?, ?, ?, ?)
                """, id, contaId, categoriaId, nome, new BigDecimal("5.00"), usuarioId);
        return id;
    }

    private ResultActions criar(String nome) throws Exception {
        return mvc.perform(post(CATEGORIAS).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("nome", nome))));
    }

    private ResultActions renomear(UUID id, String nome, Integer versao) throws Exception {
        var corpo = new java.util.HashMap<String, Object>();
        corpo.put("nome", nome);
        corpo.put("versao", versao);
        return mvc.perform(put(CATEGORIAS + "/{id}", id).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo)));
    }

    private ResultActions listar() throws Exception {
        return mvc.perform(get(CATEGORIAS).header("Authorization", "Bearer " + token));
    }

    private ResultActions consultar(UUID id) throws Exception {
        return mvc.perform(get(CATEGORIAS + "/{id}", id).header("Authorization", "Bearer " + token));
    }

    private ResultActions excluir(UUID id) throws Exception {
        return mvc.perform(delete(CATEGORIAS + "/{id}", id).header("Authorization", "Bearer " + token));
    }
}
