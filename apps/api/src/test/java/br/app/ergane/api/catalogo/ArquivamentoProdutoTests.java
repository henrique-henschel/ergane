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
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC06 — Arquivar produto. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class ArquivamentoProdutoTests {

    private static final String PRODUTOS = "/api/produtos";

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
    void arquivaSaiDaListaMasContinuaConsultavelEComHistorico() throws Exception {
        UUID pao = produto(contaId, "Pão de queijo");
        UUID venda = venda(pao);

        arquivar(pao, 0, "op-1")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.arquivadoEm").isString())
                .andExpect(jsonPath("$.versao").value(1));

        listar().andExpect(jsonPath("$.registros[*].id", not(hasItem(pao.toString()))));
        consultar(pao).andExpect(status().isOk()).andExpect(jsonPath("$.arquivadoEm").isString());

        // CA1: o histórico ainda mostra o item vendido
        assertThat(banco.queryForObject("SELECT count(*) FROM itens_venda WHERE venda_id = ? AND produto_id = ?",
                Long.class, venda, pao)).isEqualTo(1L);
    }

    @Test
    void repetirNaoGeraNovoEfeito() throws Exception {
        UUID cafe = produto(contaId, "Café");
        arquivar(cafe, 0, "op-1").andExpect(status().isOk());
        Timestamp arquivadoEm = banco.queryForObject("SELECT arquivado_em FROM produtos WHERE id = ?",
                Timestamp.class, cafe);

        // CA3: mesma chave, ou outra chave com o produto já arquivado (mesmo com versão antiga)
        arquivar(cafe, 0, "op-1").andExpect(status().isOk()).andExpect(jsonPath("$.versao").value(1));
        arquivar(cafe, 0, "op-2").andExpect(status().isOk()).andExpect(jsonPath("$.versao").value(1));

        Map<String, Object> atual = banco.queryForMap("SELECT arquivado_em, versao FROM produtos WHERE id = ?", cafe);
        assertThat(atual.get("arquivado_em")).isEqualTo(arquivadoEm);
        assertThat(atual.get("versao")).isEqualTo(1L);

        // Mesma chave com outro conteúdo é recusada
        UUID cha = produto(contaId, "Chá");
        arquivar(cha, 0, "op-1").andExpect(status().isConflict());
    }

    @Test
    void versaoDesatualizadaDadosAusentesEOutraContaNaoArquivam() throws Exception {
        UUID bolo = produto(contaId, "Bolo");
        UUID alheio = produto(cenario.conta("Mercearia"), "Aveia");

        arquivar(bolo, 5, "op-1").andExpect(status().isConflict());
        arquivar(bolo, null, "op-2").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.versao").isString());
        mvc.perform(post(PRODUTOS + "/{id}/arquivamento", bolo).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"versao\":0}"))
                .andExpect(status().isBadRequest());
        arquivar(alheio, 0, "op-3").andExpect(status().isNotFound());

        assertThat(banco.queryForObject(
                "SELECT count(*) FROM produtos WHERE conta_id = ? AND arquivado_em IS NOT NULL",
                Long.class, contaId)).isZero();
        assertThat(banco.queryForObject("SELECT arquivado_em FROM produtos WHERE id = ?", Timestamp.class, alheio))
                .isNull();
    }

    @Test
    void nomeDoArquivadoFicaLivreParaNovoCadastro() throws Exception {
        UUID antigo = produto(contaId, "Coxinha");
        arquivar(antigo, 0, "op-1").andExpect(status().isOk());

        mvc.perform(post(PRODUTOS).header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", "cadastro-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Coxinha\",\"precoVenda\":6}"))
                .andExpect(status().isCreated());
    }

    @Test
    void novaEncomendaSoAceitaProdutoAtivoDaConta() throws Exception {
        UUID ativo = produto(contaId, "Torta");
        UUID alheio = produto(cenario.conta("Mercearia"), "Aveia");
        // Arquivado antes de qualquer requisição carregá-lo no contexto da transação do teste
        UUID arquivado = produto(contaId, "Empada");
        banco.update("UPDATE produtos SET arquivado_em = now() WHERE id = ?", arquivado);

        encomendar(arquivado).andExpect(status().isConflict());
        encomendar(alheio).andExpect(status().isNotFound());
        encomendar(ativo).andExpect(status().isCreated());
        encomendar(null).andExpect(status().isCreated());
    }

    private UUID produto(UUID conta, String nome) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, nome, preco_venda, criado_por_id)
                VALUES (?, ?, ?, ?, ?)
                """, id, conta, nome, new BigDecimal("5.00"), usuarioId);
        return id;
    }

    private UUID venda(UUID produtoId) {
        UUID vendaId = UUID.randomUUID();
        banco.update("""
                INSERT INTO vendas (id, conta_id, autor_id, ocorrencia_data, situacao, origem, total_registrado)
                VALUES (?, ?, ?, ?, 'VALIDA', 'ATENDIMENTO', ?)
                """, vendaId, contaId, usuarioId, LocalDate.of(2026, 11, 20), new BigDecimal("5.00"));
        banco.update("""
                INSERT INTO itens_venda (id, venda_id, produto_id, nome_snapshot, quantidade, preco_unitario_snapshot)
                VALUES (?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID(), vendaId, produtoId, "Pão de queijo", BigDecimal.ONE, new BigDecimal("5.00"));
        return vendaId;
    }

    private ResultActions arquivar(UUID id, Integer versao, String chave) throws Exception {
        Map<String, Object> corpo = new HashMap<>();
        corpo.put("versao", versao);
        return mvc.perform(post(PRODUTOS + "/{id}/arquivamento", id).header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", chave)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo)));
    }

    private ResultActions encomendar(UUID produtoId) throws Exception {
        Map<String, Object> item = new HashMap<>();
        item.put("produtoId", produtoId);
        item.put("descricaoSnapshot", "Item");
        item.put("quantidade", 1);
        item.put("precoUnitario", 10);
        Map<String, Object> corpo = new HashMap<>();
        corpo.put("referenciaPedido", "Pedido da Maria");
        corpo.put("totalCombinado", 10);
        corpo.put("entregaPrevista", "2026-12-20");
        corpo.put("itens", List.of(item));
        return mvc.perform(post("/api/encomendas").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo)));
    }

    private ResultActions listar() throws Exception {
        return mvc.perform(get(PRODUTOS).header("Authorization", "Bearer " + token));
    }

    private ResultActions consultar(UUID id) throws Exception {
        return mvc.perform(get(PRODUTOS + "/{id}", id).header("Authorization", "Bearer " + token));
    }
}
