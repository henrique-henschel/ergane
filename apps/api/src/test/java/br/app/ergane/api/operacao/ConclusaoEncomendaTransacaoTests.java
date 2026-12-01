package br.app.ergane.api.operacao;

import br.app.ergane.api.consistencia.model.TipoEntidadeAuditada;
import br.app.ergane.api.consistencia.service.AlteracaoAuditadaService;
import br.app.ergane.api.suporte.CenarioDeAcesso;
import br.app.ergane.api.suporte.ChavesJwtDeTeste;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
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
import java.time.LocalDate;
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

/**
 * UC18 — Verifica atomicidade transacional (rollback de venda e estoque se a conclusão da encomenda falhar)
 * e concorrência (duas requisições simultâneas de conclusão geram apenas uma venda e uma única baixa de estoque).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
class ConclusaoEncomendaTransacaoTests {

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
    private UUID encomendaId;
    private String token;

    @BeforeEach
    void prepararDadosConfirmados() throws Exception {
        CenarioDeAcesso cenario = new CenarioDeAcesso(mvc, banco, senhas, json);
        autor = cenario.usuario("Confeiteira UC18");
        conta = cenario.conta("Confeitaria Transacional UC18");
        token = cenario.tokenComContaSelecionada(autor, conta);

        produto = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, nome, preco_venda, criado_por_id)
                VALUES (?, ?, ?, ?, ?)
                """, produto, conta, "Bolo de Nozes", new BigDecimal("100.00"), autor);

        banco.update("""
                INSERT INTO acompanhamentos_quantidade
                    (id, conta_id, produto_id, habilitado, saldo_referencia, data_referencia)
                VALUES (?, ?, ?, true, 10.000, '2026-12-01')
                """, UUID.randomUUID(), conta, produto);

        encomendaId = UUID.randomUUID();
        banco.update("""
                INSERT INTO encomendas
                    (id, conta_id, autor_id, referencia_pedido, descricao, total_combinado, entrega_prevista, situacao, versao)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'PRONTA', 0)
                """, encomendaId, conta, autor, "Cliente Teste", "Bolo de Nozes 2 unidades",
                new BigDecimal("200.00"), LocalDate.of(2026, 12, 20));

        banco.update("""
                INSERT INTO itens_encomenda
                    (id, encomenda_id, produto_id, descricao_snapshot, quantidade, preco_unitario)
                VALUES (?, ?, ?, ?, 2.000, 100.00)
                """, UUID.randomUUID(), encomendaId, produto, "Bolo de Nozes");
    }

    @AfterEach
    void limparFixture() {
        banco.update("UPDATE encomendas SET venda_gerada_id = NULL WHERE conta_id = ?", conta);
        banco.update("DELETE FROM obrigacoes_financeiras WHERE conta_id = ?", conta);
        banco.update("DELETE FROM itens_venda WHERE produto_id = ?", produto);
        banco.update("DELETE FROM vendas WHERE conta_id = ?", conta);
        banco.update("DELETE FROM itens_encomenda WHERE encomenda_id = ?", encomendaId);
        banco.update("DELETE FROM encomendas WHERE conta_id = ?", conta);
        banco.update("DELETE FROM acompanhamentos_quantidade WHERE conta_id = ?", conta);
        banco.update("DELETE FROM alteracoes_auditadas WHERE conta_id = ?", conta);
        banco.update("DELETE FROM operacoes_idempotentes WHERE conta_id = ?", conta);
        banco.update("DELETE FROM produtos WHERE conta_id = ?", conta);
        banco.update("DELETE FROM sessoes WHERE usuario_id = ?", autor);
        banco.update("DELETE FROM acessos_negocio WHERE usuario_id = ?", autor);
        banco.update("DELETE FROM usuarios WHERE id = ?", autor);
        banco.update("DELETE FROM contas WHERE id = ?", conta);
    }

    @Test
    @DisplayName("UC18 CA3: Falha após criar a venda reverte venda, itens, baixa de estoque e conclusão da encomenda")
    void ca3_falhaParcialReverteVendaBaixaDeEstoqueEEncomenda() throws Exception {
        String chave = UUID.randomUUID().toString();

        doAnswer(invocacao -> {
            // Dentro da transação, a venda já foi persistida e o estoque baixado para 8.000
            assertThat(contarLinhasDaConta("vendas")).isEqualTo(1);
            assertThat(saldoEstoque()).isEqualByComparingTo("8.000");
            throw new DataIntegrityViolationException("Falha simulada após criação da venda na conclusão da encomenda");
        }).doCallRealMethod()
                .when(AopTestUtils.<AlteracaoAuditadaService>getUltimateTargetObject(auditoria))
                .registrarAlteracao(eq(TipoEntidadeAuditada.ENCOMENDA), eq(encomendaId),
                        anyLong(), anyLong(), any(), any(), eq(autor), any());

        concluir(chave).andExpect(status().isConflict());

        // Tudo deve ter sofrido rollback: zero vendas, estoque intacto em 10.000 e encomenda ainda PRONTA sem vendaGeradaId
        assertThat(contarLinhasDaConta("vendas")).isZero();
        assertThat(contarItensVenda()).isZero();
        assertThat(contarLinhasDaConta("obrigacoes_financeiras")).isZero();
        assertThat(contarLinhasDaConta("operacoes_idempotentes")).isZero();
        assertThat(saldoEstoque()).isEqualByComparingTo("10.000");
        assertThat(banco.queryForObject("SELECT situacao FROM encomendas WHERE id = ?", String.class, encomendaId))
                .isEqualTo("PRONTA");
        assertThat(banco.queryForObject("SELECT venda_gerada_id FROM encomendas WHERE id = ?", UUID.class, encomendaId))
                .isNull();

        // Nova tentativa com a mesma chave agora sucede integralmente e baixa o estoque uma única vez (10 -> 8)
        concluir(chave)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("ENTREGUE"))
                .andExpect(jsonPath("$.vendaGeradaId").isString());

        verificarConclusaoUnica();
    }

    @Test
    @DisplayName("UC18 CA2: Duas requisições concorrentes (mesma chave ou chaves distintas) geram apenas uma venda e uma baixa de estoque")
    void ca2_concorrenciaComMesmaChaveEChavesDistintasNaoDuplicaVendaNemBaixaDeEstoque() throws Exception {
        String chave1 = UUID.randomUUID().toString();
        String chave2 = UUID.randomUUID().toString();

        var primeiraGravacao = new CompletableFuture<Integer>();
        var permitirCommit = new CountDownLatch(1);

        try (var executor = Executors.newFixedThreadPool(2)) {
            Future<MvcResult> primeira = executor.submit(() -> transacoes.execute(status -> {
                try {
                    int pid = banco.queryForObject("SELECT pg_backend_pid()", Integer.class);
                    MvcResult resultado = concluir(chave1).andExpect(status().isOk()).andReturn();
                    primeiraGravacao.complete(pid);
                    if (!permitirCommit.await(20, TimeUnit.SECONDS)) {
                        throw new IllegalStateException("Tempo excedido aguardando a segunda requisição");
                    }
                    return resultado;
                } catch (Exception e) {
                    primeiraGravacao.completeExceptionally(e);
                    throw new IllegalStateException(e);
                }
            }));

            Future<MvcResult> segunda;
            try {
                int pidPrimeira = primeiraGravacao.get(15, TimeUnit.SECONDS);
                // Segunda requisição concorrente com OUTRA chave tentando concluir a mesma encomenda
                segunda = executor.submit(() -> concluir(chave2).andReturn());
                await().atMost(Duration.ofSeconds(10)).until(() -> segunda.isDone() || Boolean.TRUE.equals(
                        banco.queryForObject("""
                                SELECT EXISTS (
                                    SELECT 1 FROM pg_stat_activity
                                    WHERE CAST(? AS integer) = ANY(pg_blocking_pids(pid))
                                )
                                """, Boolean.class, pidPrimeira)));
                assertThat(segunda.isDone()).as("a segunda requisição aguarda o lock da primeira transação").isFalse();
            } finally {
                permitirCommit.countDown();
            }

            MvcResult res1 = primeira.get(15, TimeUnit.SECONDS);
            MvcResult res2 = segunda.get(15, TimeUnit.SECONDS);

            assertThat(res1.getResponse().getStatus()).isEqualTo(200);
            assertThat(res2.getResponse().getStatus()).isEqualTo(200);

            JsonNode body1 = json.readTree(res1.getResponse().getContentAsByteArray());
            JsonNode body2 = json.readTree(res2.getResponse().getContentAsByteArray());
            assertThat(body2.get("vendaGeradaId").stringValue())
                    .isEqualTo(body1.get("vendaGeradaId").stringValue());
        }

        verificarConclusaoUnica();
    }

    private void verificarConclusaoUnica() {
        assertThat(contarLinhasDaConta("vendas")).isEqualTo(1);
        assertThat(contarItensVenda()).isEqualTo(1);
        assertThat(contarLinhasDaConta("obrigacoes_financeiras")).isEqualTo(1);
        assertThat(saldoEstoque()).isEqualByComparingTo("8.000");
        assertThat(banco.queryForObject("SELECT situacao FROM encomendas WHERE id = ?", String.class, encomendaId))
                .isEqualTo("ENTREGUE");
        assertThat(banco.queryForObject("SELECT venda_gerada_id FROM encomendas WHERE id = ?", UUID.class, encomendaId))
                .isNotNull();
    }

    private ResultActions concluir(String chave) throws Exception {
        return mvc.perform(post("/api/encomendas/{id}/concluir", encomendaId)
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", chave)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "versao": 0,
                          "ocorrencia": { "data": "2026-12-20" },
                          "formaPagamentoInformada": "PIX"
                        }
                        """));
    }

    private int contarLinhasDaConta(String tabela) {
        return banco.queryForObject("SELECT count(*) FROM " + tabela + " WHERE conta_id = ?",
                Integer.class, conta);
    }

    private int contarItensVenda() {
        return banco.queryForObject("SELECT count(*) FROM itens_venda WHERE produto_id = ?",
                Integer.class, produto);
    }

    private BigDecimal saldoEstoque() {
        return banco.queryForObject(
                "SELECT saldo_referencia FROM acompanhamentos_quantidade WHERE produto_id = ?",
                BigDecimal.class, produto);
    }
}
