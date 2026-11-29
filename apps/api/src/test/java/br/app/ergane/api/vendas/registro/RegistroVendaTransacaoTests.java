package br.app.ergane.api.vendas.registro;

import br.app.ergane.api.consistencia.model.TipoEntidadeAuditada;
import br.app.ergane.api.consistencia.service.AlteracaoAuditadaService;
import br.app.ergane.api.suporte.CenarioDeAcesso;
import br.app.ergane.api.suporte.ChavesJwtDeTeste;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.util.AopTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC09 — verifica concorrência e efeitos observáveis depois de commit ou rollback no PostgreSQL. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
class RegistroVendaTransacaoTests {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate banco;
    @Autowired
    private PasswordEncoder senhas;
    @Autowired
    private ObjectMapper json;
    @Autowired
    private TransactionTemplate transacoes;
    @MockitoSpyBean
    private AlteracaoAuditadaService auditoria;

    private UUID autor;
    private UUID conta;
    private UUID produto;
    private String token;

    @BeforeEach
    void prepararDadosConfirmadosAntesDasRequisicoes() throws Exception {
        CenarioDeAcesso cenario = new CenarioDeAcesso(mvc, banco, senhas, json);
        autor = cenario.usuario("Pessoa vendedora");
        conta = cenario.conta("Cafeteria UC09");
        token = cenario.tokenComContaSelecionada(autor, conta);
        produto = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, nome, preco_venda, criado_por_id)
                VALUES (?, ?, ?, ?, ?)
                """, produto, conta, "Café", new BigDecimal("4.50"), autor);
    }

    @AfterEach
    void limparApenasAFixtureDesteTeste() {
        banco.update("DELETE FROM itens_venda WHERE produto_id = ?", produto);
        banco.update("DELETE FROM alteracoes_auditadas WHERE conta_id = ?", conta);
        banco.update("DELETE FROM operacoes_idempotentes WHERE conta_id = ?", conta);
        banco.update("DELETE FROM vendas WHERE conta_id = ?", conta);
        banco.update("DELETE FROM produtos WHERE conta_id = ?", conta);
        banco.update("DELETE FROM sessoes WHERE usuario_id = ?", autor);
        banco.update("DELETE FROM acessos_negocio WHERE usuario_id = ?", autor);
        banco.update("DELETE FROM usuarios WHERE id = ?", autor);
        banco.update("DELETE FROM contas WHERE id = ?", conta);
    }

    @Test
    void devolveAMesmaVendaMesmoComDuasRequisicoesConcorrentes() throws Exception {
        RespostasConcorrentes respostas = enviarConcorrentemente(2);
        assertThat(respostas.segunda().getResponse().getStatus()).isEqualTo(201);
        assertThat(respostas.segunda().getResponse().getHeader("Location"))
                .isEqualTo(respostas.primeira().getResponse().getHeader("Location"));
        assertThat(dados(respostas.segunda())).isEqualTo(dados(respostas.primeira()));
        verificarUmUnicoRegistro();
    }

    @Test
    void rejeitaConteudoDivergenteConcorrenteComConflitoDeChave() throws Exception {
        RespostasConcorrentes respostas = enviarConcorrentemente(3);
        assertThat(respostas.segunda().getResponse().getStatus()).isEqualTo(409);
        assertThat(dados(respostas.segunda()).get("codigo").stringValue())
                .isEqualTo("CHAVE_OPERACAO_CONFLITANTE");
        verificarUmUnicoRegistro();
    }

    @Test
    void falhaNaAuditoriaReverteVendaItensEOperacaoDaMesmaTransacao() throws Exception {
        String chave = UUID.randomUUID().toString();
        doAnswer(invocacao -> {
            assertThat(contarLinhasDaConta("vendas")).isEqualTo(1);
            assertThat(contarItens()).isEqualTo(1);
            assertThat(contarLinhasDaConta("operacoes_idempotentes")).isEqualTo(1);
            throw new DataIntegrityViolationException("Falha de auditoria simulada");
        }).doCallRealMethod().when(AopTestUtils.<AlteracaoAuditadaService>getUltimateTargetObject(auditoria))
                .registrarCriacao(
                eq(TipoEntidadeAuditada.VENDA), any(UUID.class), anyLong(), eq(autor), any());

        registrar(chave, 2).andExpect(status().isConflict());
        assertThat(contarLinhasDaConta("vendas")).isZero();
        assertThat(contarItens()).isZero();
        assertThat(contarLinhasDaConta("operacoes_idempotentes")).isZero();
        assertThat(contarLinhasDaConta("alteracoes_auditadas")).isZero();

        registrar(chave, 2).andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalRegistrado").value(9.0));
        verificarUmUnicoRegistro();
    }

    private RespostasConcorrentes enviarConcorrentemente(int quantidadeSegundaVenda) throws Exception {
        String chave = UUID.randomUUID().toString();
        var primeiraGravacao = new CompletableFuture<Integer>();
        var permitirCommit = new CountDownLatch(1);

        try (var requisicoes = Executors.newFixedThreadPool(2)) {
            Future<MvcResult> primeira = requisicoes.submit(() -> transacoes.execute(status -> {
                try {
                    int primeiraConexao = banco.queryForObject("SELECT pg_backend_pid()", Integer.class);
                    MvcResult resultado = registrar(chave, 2).andExpect(status().isCreated()).andReturn();
                    primeiraGravacao.complete(primeiraConexao);
                    if (!permitirCommit.await(20, TimeUnit.SECONDS)) {
                        throw new IllegalStateException("Tempo excedido aguardando o segundo envio");
                    }
                    return resultado;
                } catch (Exception erro) {
                    primeiraGravacao.completeExceptionally(erro);
                    throw new IllegalStateException(erro);
                }
            }));
            Future<MvcResult> segunda;
            try {
                int primeiraConexao = primeiraGravacao.get(15, TimeUnit.SECONDS);
                segunda = requisicoes.submit(() -> registrar(chave, quantidadeSegundaVenda).andReturn());
                // Confirma no banco que a segunda requisição ficou bloqueada antes de liberar a primeira.
                await().atMost(Duration.ofSeconds(10)).until(() -> segunda.isDone() || Boolean.TRUE.equals(
                        banco.queryForObject("""
                                SELECT EXISTS (
                                    SELECT 1 FROM pg_stat_activity
                                    WHERE CAST(? AS integer) = ANY(pg_blocking_pids(pid))
                                )
                                """, Boolean.class, primeiraConexao)));
                assertThat(segunda.isDone()).as("a segunda requisição aguarda a primeira transação").isFalse();
            } finally {
                permitirCommit.countDown();
            }
            return new RespostasConcorrentes(primeira.get(15, TimeUnit.SECONDS), segunda.get(15, TimeUnit.SECONDS));
        }
    }

    private void verificarUmUnicoRegistro() {
        assertThat(contarLinhasDaConta("vendas")).isEqualTo(1);
        assertThat(contarItens()).isEqualTo(1);
        assertThat(contarLinhasDaConta("operacoes_idempotentes")).isEqualTo(1);
        assertThat(contarLinhasDaConta("alteracoes_auditadas")).isEqualTo(1);
    }

    private int contarLinhasDaConta(String tabela) {
        return banco.queryForObject("SELECT count(*) FROM " + tabela + " WHERE conta_id = ?",
                Integer.class, conta);
    }

    private int contarItens() {
        return banco.queryForObject("SELECT count(*) FROM itens_venda WHERE produto_id = ?",
                Integer.class, produto);
    }

    private ResultActions registrar(String chave, int quantidade) throws Exception {
        return mvc.perform(post("/api/vendas")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", chave)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "ocorrencia":{"data":"2026-11-25"},
                          "itens":[{"produtoId":"%s","quantidade":%d,"versaoProduto":0}]
                        }
                        """.formatted(produto, quantidade)));
    }

    private JsonNode dados(MvcResult resposta) throws Exception {
        return json.readTree(resposta.getResponse().getContentAsByteArray());
    }

    private record RespostasConcorrentes(MvcResult primeira, MvcResult segunda) {}
}
