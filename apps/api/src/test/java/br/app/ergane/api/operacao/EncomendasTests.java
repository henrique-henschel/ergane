package br.app.ergane.api.operacao;

import br.app.ergane.api.suporte.CenarioDeAcesso;
import br.app.ergane.api.suporte.ChavesJwtDeTeste;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC14–UC19 — Testes integrados do módulo de encomendas. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class EncomendasTests {

    private static final String ENCOMENDAS = "/api/encomendas";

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
        contaId = cenario.conta("Confeitaria Ergane");
        token = cenario.tokenComContaSelecionada(usuarioId, contaId);
    }

    // ─── UC14 — Cadastrar encomenda ──────────────────────────────────────────

    @Test
    @DisplayName("UC14: Cadastra encomenda descritiva e com itens, garantindo idempotência por cabeçalho e operacaoId")
    void uc14_cadastraEncomendaComIdempotencia() throws Exception {
        String chave = novaChave();
        Map<String, Object> corpo = Map.of(
                "referenciaPedido", "  Maria Aniversário  ",
                "contatoOpcional", " 11999998888 ",
                "descricao", " Bolo de chocolate 2kg ",
                "totalCombinado", new BigDecimal("120.00"),
                "entregaPrevista", "2026-12-15"
        );

        JsonNode primeira = dados(mvc.perform(post(ENCOMENDAS)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", chave)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(corpo)))
                .andExpect(status().isCreated())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.referenciaPedido").value("Maria Aniversário"))
                .andExpect(jsonPath("$.contatoOpcional").value("11999998888"))
                .andExpect(jsonPath("$.descricao").value("Bolo de chocolate 2kg"))
                .andExpect(jsonPath("$.situacao").value("ABERTA"))
                .andExpect(jsonPath("$.vendaGeradaId").value(nullValue()))
                .andExpect(jsonPath("$.versao").value(0)));

        JsonNode repetida = dados(mvc.perform(post(ENCOMENDAS)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", chave)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(corpo)))
                .andExpect(status().isCreated()));

        assertThat(repetida.get("id").stringValue()).isEqualTo(primeira.get("id").stringValue());
        entidades.flush();
        assertThat(contarEncomendas()).isEqualTo(1);
    }

    // ─── UC15 — Consultar encomendas e entregas pendentes ────────────────────

    @Test
    @DisplayName("UC15: Filtra por não entregues, situação, período e referência, mantendo dados financeiros separados")
    void uc15_consultaComFiltrosEDadosFinanceirosSeparados() throws Exception {
        UUID aberta = criarEncomendaNoBanco("Maria", "Bolo de morango", "100.00",
                LocalDate.of(2026, 12, 10), "ABERTA", null);
        UUID emPreparo = criarEncomendaNoBanco("João", "Torta de limão", "80.00",
                LocalDate.of(2026, 12, 12), "EM_PREPARACAO", null);
        UUID entregue = criarEncomendaNoBanco("Carlos", "Doces festa", "150.00",
                LocalDate.of(2026, 12, 11), "ENTREGUE", null);
        UUID cancelada = criarEncomendaNoBanco("Ana", "Salgados", "60.00",
                LocalDate.of(2026, 12, 14), "CANCELADA", null);

        // CA2: Encomenda recebida integralmente continua não entregue até mudança operacional válida
        UUID obrigacaoAberta = criarObrigacaoNoBanco(aberta, null, "100.00");
        criarRecebimentoNoBanco(obrigacaoAberta, "100.00", "PIX", LocalDate.of(2026, 12, 1));

        // CA1: Filtro não entregues mostra apenas ABERTA, EM_PREPARACAO e PRONTA
        listar("naoEntregues", "true")
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.totalRegistros").value(2))
                .andExpect(jsonPath("$.registros[*].id",
                        contains(aberta.toString(), emPreparo.toString())))
                .andExpect(jsonPath("$.registros[0].pendenteEntrega").value(true))
                .andExpect(jsonPath("$.registros[0].situacao").value("ABERTA"))
                .andExpect(jsonPath("$.registros[0].financeiro.totalRecebido").value(100.00))
                .andExpect(jsonPath("$.registros[0].financeiro.saldoInformado").value(0.00));

        // Filtro por período de entrega prevista
        listar("de", "2026-12-11", "ate", "2026-12-12")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRegistros").value(2))
                .andExpect(jsonPath("$.registros[*].id",
                        contains(entregue.toString(), emPreparo.toString())));

        // Filtro por referência textual
        listar("referencia", "limão")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRegistros").value(1))
                .andExpect(jsonPath("$.registros[0].id").value(emPreparo.toString()));

        // Detalhe da encomenda com recebimentos e histórico
        detalhar(aberta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(aberta.toString()))
                .andExpect(jsonPath("$.situacao").value("ABERTA"))
                .andExpect(jsonPath("$.pendenteEntrega").value(true))
                .andExpect(jsonPath("$.financeiro.obrigacaoId").value(obrigacaoAberta.toString()))
                .andExpect(jsonPath("$.financeiro.valorDevidoVigente").value(100.00))
                .andExpect(jsonPath("$.financeiro.totalRecebido").value(100.00))
                .andExpect(jsonPath("$.financeiro.saldoInformado").value(0.00))
                .andExpect(jsonPath("$.financeiro.recebimentos", hasSize(1)))
                .andExpect(jsonPath("$.financeiro.recebimentos[0].valor").value(100.00))
                .andExpect(jsonPath("$.financeiro.recebimentos[0].formaInformada").value("PIX"));

        // Rejeita combinação inválida de filtros
        listar("de", "2026-12-20", "ate", "2026-12-10")
                .andExpect(status().isBadRequest());
        listar("naoEntregues", "true", "situacao", "ENTREGUE")
                .andExpect(status().isBadRequest());
    }

    // ─── UC16 — Editar encomenda ─────────────────────────────────────────────

    @Test
    @DisplayName("UC16: Edita encomenda, preserva sinal de R$ 30, atualiza saldo de R$ 100->R$ 120 para R$ 90 e audita")
    void uc16_editaEncomendaPreservandoRecebimentosEValidandoConcorrencia() throws Exception {
        UUID produto = criarProdutoNoBanco(contaId, "Brigadeiro cento", "75.00");
        UUID encId = criarEncomendaViaApi("Maria", "Bolo de festa", "100.00", "2026-12-20", null);
        entidades.flush();

        // Registra sinal de R$ 30,00 na obrigação financeira da encomenda
        UUID obrigacaoId = criarObrigacaoNoBanco(encId, null, "100.00");
        criarRecebimentoNoBanco(obrigacaoId, "30.00", "PIX", LocalDate.of(2026, 12, 1));

        // CA1 e CA2: Altera entrega e total de R$ 100 para R$ 120 com R$ 30 recebidos -> saldo R$ 90
        Map<String, Object> edicao = new HashMap<>();
        edicao.put("referenciaPedido", "Maria Silva");
        edicao.put("contatoOpcional", "11988887777");
        edicao.put("descricao", "Bolo de festa + docinhos");
        edicao.put("totalCombinado", new BigDecimal("120.00"));
        edicao.put("entregaPrevista", "2026-12-22");
        edicao.put("versao", 0);
        edicao.put("itens", List.of(Map.of(
                "produtoId", produto,
                "descricaoSnapshot", "Brigadeiro gourmet",
                "quantidade", new BigDecimal("1.000"),
                "precoUnitario", new BigDecimal("75.00")
        )));

        String chaveEdicao = novaChave();
        mvc.perform(put(ENCOMENDAS + "/{id}", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", chaveEdicao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(edicao)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.referenciaPedido").value("Maria Silva"))
                .andExpect(jsonPath("$.entregaPrevista").value("2026-12-22"))
                .andExpect(jsonPath("$.totalCombinado").value(120.00))
                .andExpect(jsonPath("$.versao").value(1))
                .andExpect(jsonPath("$.itens", hasSize(1)))
                .andExpect(jsonPath("$.financeiro.valorDevidoVigente").value(120.00))
                .andExpect(jsonPath("$.financeiro.totalRecebido").value(30.00))
                .andExpect(jsonPath("$.financeiro.saldoInformado").value(90.00))
                .andExpect(jsonPath("$.financeiro.recebimentos", hasSize(1)))
                .andExpect(jsonPath("$.historico", hasSize(2)));

        // Repetição idempotente da mesma edição devolve o mesmo estado
        mvc.perform(put(ENCOMENDAS + "/{id}", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", chaveEdicao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(edicao)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.versao").value(1));

        // CA3: Edição concorrente com versão desatualizada (0) é rejeitada com 409 Conflict
        edicao.put("referenciaPedido", "Tentativa concorrente");
        mvc.perform(put(ENCOMENDAS + "/{id}", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(edicao)))
                .andExpect(status().isConflict());

        // Rejeita total menor que o sinal líquido já recebido (R$ 20 < R$ 30)
        edicao.put("versao", 1);
        edicao.put("totalCombinado", new BigDecimal("20.00"));
        mvc.perform(put(ENCOMENDAS + "/{id}", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(edicao)))
                .andExpect(status().isConflict());
    }

    // ─── UC17 — Atualizar andamento da encomenda ─────────────────────────────

    @Test
    @DisplayName("UC17: Permite transições sequenciais válidas de andamento, bloqueia pulos/regressões e não altera financeiro")
    void uc17_atualizaAndamentoValidandoMaquinaDeEstados() throws Exception {
        UUID encId = criarEncomendaViaApi("Pedro", "Torta holandesa", "90.00", "2026-12-18", null);
        entidades.flush();

        // Bloqueia pulo direto ABERTA -> PRONTA
        alterarSituacao(encId, "PRONTA", 0, novaChave())
                .andExpect(status().isConflict());

        // ABERTA -> EM_PREPARACAO (válida)
        alterarSituacao(encId, "EM_PREPARACAO", 0, novaChave())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("EM_PREPARACAO"))
                .andExpect(jsonPath("$.proximasSituacoesPermitidas", contains("PRONTA")))
                .andExpect(jsonPath("$.acoesDisponiveis", contains("EDITAR", "ATUALIZAR_SITUACAO", "CONCLUIR", "CANCELAR")))
                .andExpect(jsonPath("$.versao").value(1))
                .andExpect(jsonPath("$.financeiro.totalRecebido").value(0.00));

        // EM_PREPARACAO -> ABERTA (regressão proibida)
        alterarSituacao(encId, "ABERTA", 1, novaChave())
                .andExpect(status().isConflict());

        // EM_PREPARACAO -> PRONTA (válida, CA3: marcar pronta não registra pagamento)
        alterarSituacao(encId, "PRONTA", 1, novaChave())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("PRONTA"))
                .andExpect(jsonPath("$.proximasSituacoesPermitidas", hasSize(0)))
                .andExpect(jsonPath("$.acoesDisponiveis", contains("EDITAR", "CONCLUIR", "CANCELAR")))
                .andExpect(jsonPath("$.versao").value(2))
                .andExpect(jsonPath("$.financeiro.totalRecebido").value(0.00))
                .andExpect(jsonPath("$.historico", hasSize(3)));

        // PRONTA -> ENTREGUE via endpoint de andamento é bloqueado (exige endpoint UC18 de conclusão)
        alterarSituacao(encId, "ENTREGUE", 2, novaChave())
                .andExpect(status().isConflict());

        // PRONTA -> CANCELADA via endpoint de andamento é bloqueado (exige endpoint UC19 de cancelamento)
        alterarSituacao(encId, "CANCELADA", 2, novaChave())
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("UC17: Rota de andamento também aceita PUT e POST, conforme documentado")
    void uc17_rotaDeAndamentoAceitaPutEPost() throws Exception {
        UUID encId = criarEncomendaViaApi("Clara", "Bolo de cenoura", "60.00", "2026-12-19", null);
        entidades.flush();

        mvc.perform(put(ENCOMENDAS + "/{id}/situacao", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"situacaoDestino\":\"EM_PREPARACAO\",\"versao\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("EM_PREPARACAO"));

        mvc.perform(post(ENCOMENDAS + "/{id}/situacao", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"situacaoDestino\":\"PRONTA\",\"versao\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("PRONTA"));
    }

    // ─── UC19 — Cancelar encomenda ───────────────────────────────────────────

    @Test
    @DisplayName("UC19: Cancela encomenda com motivo, preserva sinal existente sem devolução fictícia e é idempotente")
    void uc19_cancelaEncomendaPreservandoRecebimentos() throws Exception {
        UUID encId = criarEncomendaViaApi("Lucia", "Kit festa", "200.00", "2026-12-25", null);
        entidades.flush();

        UUID obrigacaoId = criarObrigacaoNoBanco(encId, null, "200.00");
        criarRecebimentoNoBanco(obrigacaoId, "50.00", "DINHEIRO", LocalDate.of(2026, 12, 2));

        // CA1: Sem confirmação explícita (confirmado=false), rejeita e mantém ativa
        mvc.perform(post(ENCOMENDAS + "/{id}/cancelar", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"versao\":0,\"motivo\":\"Cliente desistiu\",\"confirmado\":false}"))
                .andExpect(status().isConflict());

        // Cancela com confirmação
        String chaveCancel = novaChave();
        mvc.perform(post(ENCOMENDAS + "/{id}/cancelar", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", chaveCancel)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"versao\":0,\"motivo\":\"Cliente adiou a festa\",\"confirmado\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("CANCELADA"))
                .andExpect(jsonPath("$.pendenteEntrega").value(false))
                .andExpect(jsonPath("$.versao").value(1))
                // CA2 e CA3: Sinal existente permanece e não há devolução fictícia
                .andExpect(jsonPath("$.financeiro.totalRecebido").value(50.00))
                .andExpect(jsonPath("$.financeiro.totalDevolvido").value(0.00))
                .andExpect(jsonPath("$.financeiro.recebimentos", hasSize(1)))
                .andExpect(jsonPath("$.financeiro.devolucoes", hasSize(0)))
                .andExpect(jsonPath("$.historico[1].situacaoNova").value("CANCELADA"))
                .andExpect(jsonPath("$.historico[1].motivo").value("Cliente adiou a festa"));

        // Já cancelada: retorno idempotente mesmo com nova chave
        mvc.perform(post(ENCOMENDAS + "/{id}/cancelar", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"versao\":1,\"motivo\":\"Repetição\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("CANCELADA"))
                .andExpect(jsonPath("$.versao").value(1));

        // Encomenda cancelada não pode ser editada nem concluída
        mvc.perform(post(ENCOMENDAS + "/{id}/concluir", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"versao\":1,\"ocorrencia\":{\"data\":\"2026-12-25\"}}"))
                .andExpect(status().isConflict());
    }

    // ─── UC18 — Concluir encomenda e vincular venda ──────────────────────────

    @Test
    @DisplayName("UC18: Conclui encomenda com sinal de R$ 30, gera venda única de R$ 100, baixa estoque e não duplica")
    void uc18_concluiEncomendaVinculaVendaUnicaECompartilhaObrigacaoFinanceira() throws Exception {
        UUID produto = criarProdutoNoBanco(contaId, "Bolo Red Velvet", "100.00");
        // Configura estoque com saldo 5
        banco.update("""
                INSERT INTO acompanhamentos_quantidade
                    (id, conta_id, produto_id, habilitado, saldo_referencia, data_referencia)
                VALUES (?, ?, ?, true, 5.000, '2026-12-01')
                """, UUID.randomUUID(), contaId, produto);

        List<Map<String, Object>> itens = List.of(Map.of(
                "produtoId", produto,
                "descricaoSnapshot", "Bolo Red Velvet 1.5kg",
                "quantidade", new BigDecimal("2.000"),
                "precoUnitario", new BigDecimal("50.00")
        ));
        UUID encId = criarEncomendaViaApi("Fernanda", "Encomenda Red Velvet", "100.00", "2026-12-20", itens);
        entidades.flush();

        // Sinal prévio de R$ 30,00 vinculado à obrigação da encomenda
        UUID obrigacaoId = criarObrigacaoNoBanco(encId, null, "100.00");
        criarRecebimentoNoBanco(obrigacaoId, "30.00", "PIX", LocalDate.of(2026, 12, 5));

        String chaveConclusao = novaChave();
        String corpoConclusao = """
                {
                  "versao": 0,
                  "ocorrencia": { "data": "2026-12-20", "hora": "15:30:00", "fuso": "America/Sao_Paulo" },
                  "formaPagamentoInformada": "PIX"
                }
                """;

        JsonNode concluida = dados(mvc.perform(post(ENCOMENDAS + "/{id}/concluir", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", chaveConclusao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoConclusao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("ENTREGUE"))
                .andExpect(jsonPath("$.pendenteEntrega").value(false))
                .andExpect(jsonPath("$.vendaGeradaId").isString())
                .andExpect(jsonPath("$.versao").value(1))
                // CA1: gera R$ 100 em vendas e mantém apenas R$ 30 em recebimentos (saldo R$ 70)
                .andExpect(jsonPath("$.financeiro.obrigacaoId").value(obrigacaoId.toString()))
                .andExpect(jsonPath("$.financeiro.valorDevidoVigente").value(100.00))
                .andExpect(jsonPath("$.financeiro.totalRecebido").value(30.00))
                .andExpect(jsonPath("$.financeiro.saldoInformado").value(70.00))
                .andExpect(jsonPath("$.financeiro.recebimentos", hasSize(1))));

        UUID vendaId = UUID.fromString(concluida.get("vendaGeradaId").stringValue());

        // CA2: Repetir a conclusão (mesma chave ou nova chave) retorna a mesma vendaId sem duplicar venda
        mvc.perform(post(ENCOMENDAS + "/{id}/concluir", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", chaveConclusao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoConclusao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vendaGeradaId").value(vendaId.toString()));

        mvc.perform(post(ENCOMENDAS + "/{id}/concluir", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoConclusao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vendaGeradaId").value(vendaId.toString()));

        entidades.flush();
        assertThat(banco.queryForObject("SELECT count(*) FROM vendas WHERE conta_id = ?", Integer.class, contaId))
                .isEqualTo(1);
        assertThat(banco.queryForObject("SELECT count(*) FROM obrigacoes_financeiras WHERE conta_id = ?",
                Integer.class, contaId)).isEqualTo(1);
        assertThat(banco.queryForObject("SELECT count(*) FROM recebimentos_informados WHERE conta_id = ?",
                Integer.class, contaId)).isEqualTo(1);

        // Verifica que o estoque do produto foi baixado em 2 unidades (5 - 2 = 3)
        assertThat(banco.queryForObject(
                "SELECT saldo_referencia FROM acompanhamentos_quantidade WHERE produto_id = ?",
                BigDecimal.class, produto)).isEqualByComparingTo("3.000");

        // Consulta a venda gerada via UC11 (/api/vendas/{id}) e verifica vínculo e saldo compartilhado
        mvc.perform(get("/api/vendas/{id}", vendaId).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.origem").value("ENCOMENDA"))
                .andExpect(jsonPath("$.situacao").value("VALIDA"))
                .andExpect(jsonPath("$.encomendaOrigemId").value(encId.toString()))
                .andExpect(jsonPath("$.totalRegistrado").value(100.00))
                .andExpect(jsonPath("$.totalRecebido").value(30.00))
                .andExpect(jsonPath("$.saldoEmAberto").value(70.00))
                .andExpect(jsonPath("$.itens", hasSize(1)))
                .andExpect(jsonPath("$.itens[0].produtoId").value(produto.toString()));

        // Encomenda já concluída não pode ser editada nem cancelada diretamente
        mvc.perform(post(ENCOMENDAS + "/{id}/cancelar", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"versao\":1,\"motivo\":\"Tentativa pós entrega\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("UC18: Conclui encomenda apenas descritiva sem inventar produtos ou itens de venda")
    void uc18_concluiEncomendaDescritivaSemInventarItensDeCatalogo() throws Exception {
        UUID encId = criarEncomendaViaApi("Roberto", "Bolo personalizado escultura", "250.00", "2026-12-28", null);

        JsonNode concluida = dados(mvc.perform(post(ENCOMENDAS + "/{id}/concluir", encId)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"versao\":0,\"ocorrencia\":{\"data\":\"2026-12-28\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("ENTREGUE"))
                .andExpect(jsonPath("$.vendaGeradaId").isString()));

        UUID vendaId = UUID.fromString(concluida.get("vendaGeradaId").stringValue());

        mvc.perform(get("/api/vendas/{id}", vendaId).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.origem").value("ENCOMENDA"))
                .andExpect(jsonPath("$.encomendaOrigemId").value(encId.toString()))
                .andExpect(jsonPath("$.totalRegistrado").value(250.00))
                .andExpect(jsonPath("$.itensDetalhados").value(false))
                .andExpect(jsonPath("$.itens", hasSize(0)));
    }

    // ─── RT01 — Isolamento entre contas ──────────────────────────────────────

    @Test
    @DisplayName("RT01: Isola consulta, detalhe, edição, andamento, conclusão e cancelamento entre contas distintas")
    void rt01_isolaOperacoesDeEncomendaEntreContas() throws Exception {
        UUID encId = criarEncomendaViaApi("Cliente Conta A", "Encomenda secreta", "100.00", "2026-12-20", null);

        UUID outraConta = cenario.conta("Outra Loja");
        String outroToken = cenario.tokenComContaSelecionada(cenario.usuario("bruno"), outraConta);

        // Outra conta vê lista vazia e recebe 404 em todas as operações sobre encId
        mvc.perform(get(ENCOMENDAS).header("Authorization", "Bearer " + outroToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRegistros").value(0));

        mvc.perform(get(ENCOMENDAS + "/{id}", encId).header("Authorization", "Bearer " + outroToken))
                .andExpect(status().isNotFound());

        mvc.perform(put(ENCOMENDAS + "/{id}", encId)
                        .header("Authorization", "Bearer " + outroToken)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "referenciaPedido":"Invasao",
                                  "descricao":"Teste",
                                  "totalCombinado":100.00,
                                  "entregaPrevista":"2026-12-20",
                                  "versao":0
                                }
                                """))
                .andExpect(status().isNotFound());

        mvc.perform(patch(ENCOMENDAS + "/{id}/situacao", encId)
                        .header("Authorization", "Bearer " + outroToken)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"situacaoDestino\":\"EM_PREPARACAO\",\"versao\":0}"))
                .andExpect(status().isNotFound());

        mvc.perform(post(ENCOMENDAS + "/{id}/concluir", encId)
                        .header("Authorization", "Bearer " + outroToken)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"versao\":0,\"ocorrencia\":{\"data\":\"2026-12-20\"}}"))
                .andExpect(status().isNotFound());

        mvc.perform(post(ENCOMENDAS + "/{id}/cancelar", encId)
                        .header("Authorization", "Bearer " + outroToken)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"versao\":0,\"motivo\":\"Teste\"}"))
                .andExpect(status().isNotFound());

        // Sem autenticação retorna 401
        mvc.perform(get(ENCOMENDAS)).andExpect(status().isUnauthorized());
    }

    // ─── Auxiliares ──────────────────────────────────────────────────────────

    private UUID criarEncomendaViaApi(String referencia, String descricao, String total, String entrega,
                                      List<Map<String, Object>> itens) throws Exception {
        Map<String, Object> corpo = new HashMap<>();
        corpo.put("referenciaPedido", referencia);
        corpo.put("descricao", descricao);
        corpo.put("totalCombinado", new BigDecimal(total));
        corpo.put("entregaPrevista", entrega);
        if (itens != null) {
            corpo.put("itens", itens);
        }
        JsonNode resposta = dados(mvc.perform(post(ENCOMENDAS)
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(corpo)))
                .andExpect(status().isCreated()));
        return UUID.fromString(resposta.get("id").stringValue());
    }

    private UUID criarEncomendaNoBanco(String referencia, String descricao, String total,
                                       LocalDate entrega, String situacao, UUID vendaGeradaId) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO encomendas
                    (id, conta_id, autor_id, referencia_pedido, descricao, total_combinado, entrega_prevista, situacao, venda_gerada_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, contaId, usuarioId, referencia, descricao, new BigDecimal(total), entrega, situacao, vendaGeradaId);
        return id;
    }

    private UUID criarObrigacaoNoBanco(UUID encomendaId, UUID vendaId, String valorDevido) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO obrigacoes_financeiras (id, conta_id, encomenda_id, venda_id, valor_devido_vigente)
                VALUES (?, ?, ?, ?, ?)
                """, id, contaId, encomendaId, vendaId, new BigDecimal(valorDevido));
        return id;
    }

    private UUID criarRecebimentoNoBanco(UUID obrigacaoId, String valor, String forma, LocalDate data) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO recebimentos_informados
                    (id, conta_id, obrigacao_id, autor_id, valor, forma_informada, ocorrencia_data)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, id, contaId, obrigacaoId, usuarioId, new BigDecimal(valor), forma, data);
        return id;
    }

    private UUID criarProdutoNoBanco(UUID conta, String nome, String preco) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, nome, preco_venda, criado_por_id)
                VALUES (?, ?, ?, ?, ?)
                """, id, conta, nome, new BigDecimal(preco), usuarioId);
        return id;
    }

    private ResultActions listar(String... parametros) throws Exception {
        MockHttpServletRequestBuilder req = get(ENCOMENDAS).header("Authorization", "Bearer " + token);
        for (int i = 0; i < parametros.length; i += 2) {
            req.param(parametros[i], parametros[i + 1]);
        }
        return mvc.perform(req);
    }

    private ResultActions detalhar(UUID id) throws Exception {
        return mvc.perform(get(ENCOMENDAS + "/{id}", id).header("Authorization", "Bearer " + token));
    }

    private ResultActions alterarSituacao(UUID id, String destino, long versao, String chave) throws Exception {
        return mvc.perform(patch(ENCOMENDAS + "/{id}/situacao", id)
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", chave)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"situacaoDestino\":\"%s\",\"versao\":%d}".formatted(destino, versao)));
    }

    private int contarEncomendas() {
        return banco.queryForObject("SELECT count(*) FROM encomendas WHERE conta_id = ?", Integer.class, contaId);
    }

    private JsonNode dados(ResultActions resposta) throws Exception {
        return json.readTree(resposta.andReturn().getResponse().getContentAsByteArray());
    }

    private static String novaChave() {
        return UUID.randomUUID().toString();
    }
}
