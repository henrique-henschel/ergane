package br.app.ergane.api.catalogo;

import br.app.ergane.api.suporte.CenarioDeAcesso;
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
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class AjusteQuantidadeTests {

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
    void criaAcompanhamentoQuandoProdutoNaoPossuiaControleEPersisteNoBanco() throws Exception {
        UUID produtoId = produto("Pastel de Carne");

        ajustar(token, produtoId, """
                {"saldo":20}
                """)
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.id").value(produtoId.toString()))
                .andExpect(jsonPath("$.quantidade.situacao").value("COM_SALDO"))
                .andExpect(jsonPath("$.quantidade.saldoReferencia").value(20))
                .andExpect(jsonPath("$.quantidade.dataReferencia").isString());

        entidades.flush();
        assertThat(banco.queryForObject(
                "SELECT habilitado FROM acompanhamentos_quantidade WHERE produto_id = ?",
                Boolean.class, produtoId)).isTrue();
        assertThat(banco.queryForObject(
                "SELECT saldo_referencia FROM acompanhamentos_quantidade WHERE produto_id = ?",
                BigDecimal.class, produtoId)).isEqualByComparingTo("20");

        mvc.perform(get(PRODUTOS + "/{id}", produtoId).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantidade.situacao").value("COM_SALDO"))
                .andExpect(jsonPath("$.quantidade.saldoReferencia").value(20));
    }

    @Test
    void atualizaAcompanhamentoExistentePreservandoLimiteMinimoEPolitica() throws Exception {
        UUID produtoId = produto("Coxinha");
        banco.update("""
                INSERT INTO acompanhamentos_quantidade
                    (id, conta_id, produto_id, habilitado, saldo_referencia, data_referencia, politica_insuficiencia, limite_minimo)
                VALUES (?, ?, ?, true, 12, ?, 'AVISO', 5)
                """, UUID.randomUUID(), contaId, produtoId, LocalDate.of(2026, 11, 1));

        ajustar(token, produtoId, """
                {"saldo":0}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantidade.situacao").value("SEM_SALDO"))
                .andExpect(jsonPath("$.quantidade.saldoReferencia").value(0))
                .andExpect(jsonPath("$.quantidade.limiteMinimo").value(5));

        entidades.flush();
        assertThat(banco.queryForObject(
                "SELECT saldo_referencia FROM acompanhamentos_quantidade WHERE produto_id = ?",
                BigDecimal.class, produtoId)).isEqualByComparingTo("0");
        assertThat(banco.queryForObject(
                "SELECT politica_insuficiencia FROM acompanhamentos_quantidade WHERE produto_id = ?",
                String.class, produtoId)).isEqualTo("AVISO");
    }

    @Test
    void rejeitaSaldoInvalidoIndicandoOCampo() throws Exception {
        UUID produtoId = produto("Suco");

        ajustar(token, produtoId, "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.saldo").isString());
        ajustar(token, produtoId, """
                {"saldo":-1}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.saldo").isString());
        ajustar(token, produtoId, """
                {"saldo":1.1234}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.saldo").isString());
    }

    @Test
    void isolaAjustePorConta() throws Exception {
        UUID outraConta = cenario.conta("Mercearia");
        UUID alheio = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, nome, preco_venda, criado_por_id)
                VALUES (?, ?, 'Aveia', 10.00, ?)
                """, alheio, outraConta, usuarioId);

        ajustar(token, alheio, """
                {"saldo":15}
                """).andExpect(status().isNotFound());

        mvc.perform(put(PRODUTOS + "/{id}/quantidade", alheio)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"saldo\":15}"))
                .andExpect(status().isUnauthorized());

        UUID carla = cenario.usuario("carla");
        cenario.vincular(carla, contaId);
        ajustar(cenario.login(carla), alheio, """
                {"saldo":15}
                """).andExpect(status().isConflict());
    }

    private UUID produto(String nome) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, nome, preco_venda, criado_por_id)
                VALUES (?, ?, ?, 6.00, ?)
                """, id, contaId, nome, usuarioId);
        return id;
    }

    private ResultActions ajustar(String bearer, UUID produtoId, String corpo) throws Exception {
        return mvc.perform(put(PRODUTOS + "/{id}/quantidade", produtoId)
                .header("Authorization", "Bearer " + bearer)
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo));
    }
}
