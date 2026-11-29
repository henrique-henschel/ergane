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
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC05 — Editar produto preservando vendas anteriores. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class EdicaoProdutoTests {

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
    void editaTodosOsCamposIncrementaVersaoERemoveOpcionalEnviadoNulo() throws Exception {
        UUID doces = cenario.categoria(contaId, "Doces");
        UUID bolo = produto(contaId, null, "Bolo", null);
        banco.update("UPDATE produtos SET custo_unitario = 3.00 WHERE id = ?", bolo);

        Map<String, Object> corpo = corpo("  Bolo de cenoura  ", "12.50", 0);
        corpo.put("diferenciador", " Fatia ");
        corpo.put("descricao", "Com cobertura");
        corpo.put("categoriaId", doces);
        corpo.put("validade", "2027-01-31");
        corpo.put("custoUnitario", null);

        editar(bolo, corpo)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Bolo de cenoura"))
                .andExpect(jsonPath("$.diferenciador").value("Fatia"))
                .andExpect(jsonPath("$.descricao").value("Com cobertura"))
                .andExpect(jsonPath("$.precoVenda").value(12.50))
                .andExpect(jsonPath("$.custoUnitario").value(nullValue()))
                .andExpect(jsonPath("$.categoriaId").value(doces.toString()))
                .andExpect(jsonPath("$.validade").value("2027-01-31"))
                .andExpect(jsonPath("$.versao").value(1))
                .andExpect(jsonPath("$.quantidade.situacao").value("SEM_ACOMPANHAMENTO"));

        // RT04: custo removido fica ausente, não zero
        assertThat(banco.queryForObject("SELECT custo_unitario FROM produtos WHERE id = ?", BigDecimal.class, bolo))
                .isNull();
    }

    @Test
    void vendaAnteriorConservaPrecoENomeDoMomento() throws Exception {
        UUID pao = produto(contaId, null, "Pão de queijo", "4.50");
        UUID venda = venda(pao, "Pão de queijo", "4.50");

        editar(pao, corpo("Pão de queijo grande", "5.00", 0)).andExpect(status().isOk());

        // CA1 e CA2: o item histórico não acompanha o cadastro
        Map<String, Object> item = banco.queryForMap(
                "SELECT nome_snapshot, preco_unitario_snapshot FROM itens_venda WHERE venda_id = ?", venda);
        assertThat(item.get("nome_snapshot")).isEqualTo("Pão de queijo");
        assertThat((BigDecimal) item.get("preco_unitario_snapshot")).isEqualByComparingTo("4.50");
        assertThat(banco.queryForObject("SELECT preco_venda FROM produtos WHERE id = ?", BigDecimal.class, pao))
                .isEqualByComparingTo("5.00");
    }

    @Test
    void versaoDesatualizadaNaoSobrescreve() throws Exception {
        UUID cafe = produto(contaId, null, "Café", null);
        editar(cafe, corpo("Café coado", "6.00", 0)).andExpect(status().isOk());

        // CA3: segunda pessoa ainda com a versão 0
        editar(cafe, corpo("Café expresso", "7.00", 0)).andExpect(status().isConflict());
        consultar(cafe)
                .andExpect(jsonPath("$.nome").value("Café coado"))
                .andExpect(jsonPath("$.versao").value(1));

        editar(cafe, corpo("Café expresso", "7.00", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.versao").isString());
    }

    @Test
    void nomeDeOutroProdutoAtivoExigeDiferenciadorMasOProprioNomeNaoConflita() throws Exception {
        produto(contaId, null, "Camiseta", null);
        UUID regata = produto(contaId, null, "Regata", null);

        editar(regata, corpo("camiseta", "40.00", 0))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.campos.diferenciador").isString());

        Map<String, Object> comTamanho = corpo("Camiseta", "40.00", 0);
        comTamanho.put("diferenciador", "G");
        editar(regata, comTamanho).andExpect(status().isOk());

        editar(regata, corpo("REGATA", "45.00", 1)).andExpect(status().isOk());
        editar(regata, corpo("REGATA", "50.00", 2)).andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("REGATA"));
    }

    @Test
    void moverProdutosEsvaziaACategoriaQuePodeSerExcluida() throws Exception {
        UUID antiga = cenario.categoria(contaId, "Antiga");
        UUID nova = cenario.categoria(contaId, "Nova");
        UUID primeiro = produto(contaId, antiga, "Suco", null);
        UUID segundo = produto(contaId, antiga, "Água", null);

        Map<String, Object> paraNova = corpo("Suco", "5.00", 0);
        paraNova.put("categoriaId", nova);
        editar(primeiro, paraNova).andExpect(jsonPath("$.categoriaId").value(nova.toString()));
        editar(segundo, corpo("Água", "5.00", 0)).andExpect(jsonPath("$.categoriaId").value(nullValue()));

        mvc.perform(delete("/api/categorias/{id}", antiga).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
    }

    @Test
    void isolaPorContaERejeitaDadosInvalidos() throws Exception {
        UUID outraConta = cenario.conta("Mercearia");
        UUID categoriaAlheia = cenario.categoria(outraConta, "Cereais");
        UUID produtoAlheio = produto(outraConta, null, "Aveia", null);
        UUID meu = produto(contaId, null, "Granola", null);

        Map<String, Object> comCategoriaAlheia = corpo("Granola", "5.00", 0);
        comCategoriaAlheia.put("categoriaId", categoriaAlheia);
        editar(meu, comCategoriaAlheia).andExpect(status().isNotFound());

        editar(produtoAlheio, corpo("Aveia em flocos", "5.00", 0)).andExpect(status().isNotFound());
        assertThat(banco.queryForObject("SELECT nome FROM produtos WHERE id = ?", String.class, produtoAlheio))
                .isEqualTo("Aveia");

        editar(meu, corpo(" ", "5.00", 0))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nome").isString());
        editar(meu, corpo("Granola", "-1.00", 0))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.precoVenda").isString());

        mvc.perform(put(PRODUTOS + "/{id}", meu).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(corpo("Granola", "5.00", 0))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void arquivadoPodeTrocarDeCategoriaParaLiberarAExclusao() throws Exception {
        UUID antiga = cenario.categoria(contaId, "Antiga");
        // Arquivado antes de qualquer requisição carregá-lo no contexto da transação do teste
        UUID arquivado = produto(contaId, antiga, "Muesli", null);
        banco.update("UPDATE produtos SET arquivado_em = now() WHERE id = ?", arquivado);
        produto(contaId, null, "Muesli", null);

        // Mesmo nome de um ativo: arquivado não disputa nome (o índice único é só de ativos)
        editar(arquivado, corpo("Muesli", "6.00", 0))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categoriaId").value(nullValue()))
                .andExpect(jsonPath("$.arquivadoEm").isString());

        mvc.perform(delete("/api/categorias/{id}", antiga).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
    }

    private UUID produto(UUID conta, UUID categoriaId, String nome, String preco) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, categoria_id, nome, preco_venda, criado_por_id)
                VALUES (?, ?, ?, ?, ?, ?)
                """, id, conta, categoriaId, nome, new BigDecimal(preco == null ? "5.00" : preco), usuarioId);
        return id;
    }

    private UUID venda(UUID produtoId, String nome, String preco) {
        UUID vendaId = UUID.randomUUID();
        banco.update("""
                INSERT INTO vendas (id, conta_id, autor_id, ocorrencia_data, situacao, origem, total_registrado)
                VALUES (?, ?, ?, ?, 'VALIDA', 'ATENDIMENTO', ?)
                """, vendaId, contaId, usuarioId, LocalDate.of(2026, 11, 20), new BigDecimal(preco));
        banco.update("""
                INSERT INTO itens_venda (id, venda_id, produto_id, nome_snapshot, quantidade, preco_unitario_snapshot)
                VALUES (?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID(), vendaId, produtoId, nome, BigDecimal.ONE, new BigDecimal(preco));
        return vendaId;
    }

    private static Map<String, Object> corpo(String nome, String preco, Integer versao) {
        Map<String, Object> corpo = new HashMap<>();
        corpo.put("nome", nome);
        corpo.put("precoVenda", new BigDecimal(preco));
        corpo.put("versao", versao);
        return corpo;
    }

    private ResultActions editar(UUID id, Map<String, Object> corpo) throws Exception {
        return mvc.perform(put(PRODUTOS + "/{id}", id).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo)));
    }

    private ResultActions consultar(UUID id) throws Exception {
        return mvc.perform(get(PRODUTOS + "/{id}", id).header("Authorization", "Bearer " + token));
    }
}
