package br.app.ergane.api.catalogo;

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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC04 — Consultar e localizar produtos. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class ConsultaProdutosTests {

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
    void buscaPorParteDoNomeSemDiferenciarMaiusculasEncontraProdutoSemAcompanhamento() throws Exception {
        produto(contaId, null, "Pão de Queijo", null);
        produto(contaId, null, "Café", null);

        listar("nome", "  QUEIJO ")
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.totalRegistros").value(1))
                .andExpect(jsonPath("$.registros[0].nome").value("Pão de Queijo"))
                .andExpect(jsonPath("$.registros[0].quantidade.situacao").value("SEM_ACOMPANHAMENTO"))
                .andExpect(jsonPath("$.registros[0].quantidade.saldoReferencia").value(nullValue()));
    }

    @Test
    void curingasDaBuscaSaoTratadosComoTexto() throws Exception {
        produto(contaId, null, "Desconto 10%", null);
        produto(contaId, null, "Bolo", null);

        listar("nome", "%").andExpect(jsonPath("$.registros[*].nome", contains("Desconto 10%")));
        listar("nome", "_").andExpect(jsonPath("$.totalRegistros").value(0));
    }

    @Test
    void filtraSemCategoriaECategoriaCombinadosComNome() throws Exception {
        UUID doces = cenario.categoria(contaId, "Doces");
        produto(contaId, doces, "Brigadeiro", null);
        produto(contaId, doces, "Bolo de cenoura", null);
        produto(contaId, null, "Bolo simples", null);

        listar("semCategoria", "true")
                .andExpect(jsonPath("$.registros[*].nome", contains("Bolo simples")));
        listar("categoriaId", doces.toString())
                .andExpect(jsonPath("$.registros[*].nome", contains("Bolo de cenoura", "Brigadeiro")));
        listar("categoriaId", doces.toString(), "nome", "bolo")
                .andExpect(jsonPath("$.registros[*].nome", contains("Bolo de cenoura")));
    }

    @Test
    void distingueSaldoDesconhecidoDeSaldoZero() throws Exception {
        UUID desconhecido = produto(contaId, null, "Coxinha", null);
        UUID zerado = produto(contaId, null, "Esfiha", null);
        UUID comSaldo = produto(contaId, null, "Kibe", null);
        UUID desabilitado = produto(contaId, null, "Pastel", null);
        produto(contaId, null, "Suco", null);
        acompanhamento(desconhecido, true, null, null);
        acompanhamento(zerado, true, BigDecimal.ZERO, new BigDecimal("5"));
        acompanhamento(comSaldo, true, new BigDecimal("12.5"), null);
        acompanhamento(desabilitado, false, new BigDecimal("3"), null);

        listar("situacaoQuantidade", "SALDO_DESCONHECIDO")
                .andExpect(jsonPath("$.registros[*].nome", contains("Coxinha")))
                .andExpect(jsonPath("$.registros[0].quantidade.saldoReferencia").value(nullValue()));
        listar("situacaoQuantidade", "SEM_SALDO")
                .andExpect(jsonPath("$.registros[*].nome", contains("Esfiha")))
                .andExpect(jsonPath("$.registros[0].quantidade.saldoReferencia").value(0))
                .andExpect(jsonPath("$.registros[0].quantidade.limiteMinimo").value(5));
        listar("situacaoQuantidade", "COM_SALDO")
                .andExpect(jsonPath("$.registros[*].nome", contains("Kibe")));
        listar("situacaoQuantidade", "SEM_ACOMPANHAMENTO")
                .andExpect(jsonPath("$.registros[*].nome", contains("Pastel", "Suco")))
                .andExpect(jsonPath("$.registros[0].quantidade.saldoReferencia").value(nullValue()));

        consultar(token, desconhecido)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantidade.situacao").value("SALDO_DESCONHECIDO"));
    }

    @Test
    void ordenaNomesIguaisPeloDiferenciadorEPagina() throws Exception {
        produto(contaId, null, "Camiseta", "P");
        produto(contaId, null, "camiseta", "G");
        produto(contaId, null, "Camiseta", "M");
        produto(contaId, null, "Avental", null);

        listar("tamanho", "2")
                .andExpect(jsonPath("$.registros[*].diferenciador", contains(nullValue(), is("G"))))
                .andExpect(jsonPath("$.pagina").value(0))
                .andExpect(jsonPath("$.tamanho").value(2))
                .andExpect(jsonPath("$.totalRegistros").value(4))
                .andExpect(jsonPath("$.totalPaginas").value(2));
        listar("tamanho", "2", "pagina", "1")
                .andExpect(jsonPath("$.registros[*].diferenciador", contains("M", "P")));
        listar("ordem", "za")
                .andExpect(jsonPath("$.registros[*].nome", contains("Camiseta", "Camiseta", "camiseta", "Avental")))
                .andExpect(jsonPath("$.registros[*].diferenciador",
                        contains(is("P"), is("M"),
                                is("G"), nullValue())));
    }

    @Test
    void arquivadosNaoAparecemNaListaMasTemDetalhe() throws Exception {
        UUID arquivado = produto(contaId, null, "Sonho", null);
        produto(contaId, null, "Sonho de creme", null);
        banco.update("UPDATE produtos SET arquivado_em = now() WHERE id = ?", arquivado);

        listar("nome", "sonho").andExpect(jsonPath("$.registros[*].nome", contains("Sonho de creme")));
        consultar(token, arquivado)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.arquivadoEm").isString());
    }

    @Test
    void detalheIndicaCamposNaoInformadosComoNulos() throws Exception {
        UUID id = produto(contaId, null, "Pão", null);

        consultar(token, id)
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.diferenciador").value(nullValue()))
                .andExpect(jsonPath("$.descricao").value(nullValue()))
                .andExpect(jsonPath("$.custoUnitario").value(nullValue()))
                .andExpect(jsonPath("$.categoriaId").value(nullValue()))
                .andExpect(jsonPath("$.validade").value(nullValue()))
                .andExpect(jsonPath("$.quantidade.situacao").value("SEM_ACOMPANHAMENTO"));
    }

    @Test
    void isolaListaEDetalhePorConta() throws Exception {
        UUID outraConta = cenario.conta("Mercearia");
        UUID categoriaAlheia = cenario.categoria(outraConta, "Cereais");
        UUID alheio = produto(outraConta, categoriaAlheia, "Aveia", null);
        produto(contaId, null, "Pão", null);

        listar().andExpect(jsonPath("$.registros[*].nome", contains("Pão")));
        listar("nome", "aveia").andExpect(jsonPath("$.totalRegistros").value(0));
        listar("categoriaId", categoriaAlheia.toString()).andExpect(jsonPath("$.totalRegistros").value(0));
        consultar(token, alheio).andExpect(status().isNotFound());

        mvc.perform(get(PRODUTOS)).andExpect(status().isUnauthorized());

        UUID carla = cenario.usuario("carla");
        cenario.vincular(carla, contaId);
        mvc.perform(get(PRODUTOS).header("Authorization", "Bearer " + cenario.login(carla)))
                .andExpect(status().isConflict());
    }

    @Test
    void rejeitaFiltrosInvalidos() throws Exception {
        listar("tamanho", "500").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.tamanho").isString());
        listar("pagina", "-1").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.pagina").isString());
        listar("situacaoQuantidade", "DISPONIVEL").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.situacaoQuantidade").isString());
        listar("ordem", "preco").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.ordem").isString());
        listar("nome", "x".repeat(101)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nome").isString());
        listar("categoriaId", UUID.randomUUID().toString(), "semCategoria", "true")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.categoriaValida").isString());
        listar("categoriaId", "nao-e-uuid").andExpect(status().isBadRequest());
    }

    private UUID produto(UUID conta, UUID categoriaId, String nome, String diferenciador) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, categoria_id, nome, diferenciador, preco_venda, criado_por_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, id, conta, categoriaId, nome, diferenciador, new BigDecimal("5.00"), usuarioId);
        return id;
    }

    private void acompanhamento(UUID produtoId, boolean habilitado, BigDecimal saldo, BigDecimal limiteMinimo) {
        banco.update("""
                INSERT INTO acompanhamentos_quantidade
                    (id, conta_id, produto_id, habilitado, saldo_referencia, data_referencia, limite_minimo)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID(), contaId, produtoId, habilitado, saldo,
                saldo == null ? null : LocalDate.of(2026, 11, 1), limiteMinimo);
    }

    private ResultActions listar(String... parametros) throws Exception {
        MockHttpServletRequestBuilder requisicao = get(PRODUTOS).header("Authorization", "Bearer " + token);
        for (int i = 0; i < parametros.length; i += 2) {
            requisicao.param(parametros[i], parametros[i + 1]);
        }
        return mvc.perform(requisicao);
    }

    private ResultActions consultar(String token, UUID id) throws Exception {
        return mvc.perform(get(PRODUTOS + "/{id}", id).header("Authorization", "Bearer " + token));
    }
}
