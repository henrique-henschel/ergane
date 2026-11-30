package br.app.ergane.api.vendas.registro;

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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC09 e UC11 — registro e leitura da venda através das rotas autenticadas. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class RegistroVendaRotasTests {

    private static final String VENDAS = "/api/vendas";
    private static final String OCORRENCIA = "2026-11-25";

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
    private UUID conta;
    private UUID autor;
    private String token;

    @BeforeEach
    void preparar() throws Exception {
        cenario = new CenarioDeAcesso(mvc, banco, senhas, json);
        conta = cenario.conta("Padaria UC09");
        autor = cenario.usuario("Pessoa vendedora");
        token = cenario.tokenComContaSelecionada(autor, conta);
    }

    @Test
    void registraDoisCafesPorNoveReaisEConsultaOsDadosHistoricos() throws Exception {
        UUID cafe = produto(conta, "Café", "Coado", "4.50", null);
        ResultActions criacao = registrar(novaChave(), corpo(item(cafe, 2, 0)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.situacao").value("VALIDA"))
                .andExpect(jsonPath("$.versao").value(0))
                .andExpect(jsonPath("$.itens[0].subtotal").value(9.0));
        JsonNode venda = dados(criacao);
        UUID id = UUID.fromString(venda.get("id").stringValue());
        criacao.andExpect(header().string("Location", VENDAS + "/" + id));
        assertThat(venda.get("totalRegistrado").decimalValue()).isEqualByComparingTo("9.00");
        assertThat(banco.queryForObject("SELECT autor_id FROM vendas WHERE id = ? AND conta_id = ?",
                UUID.class, id, conta)).isEqualTo(autor);
        assertThat(banco.queryForObject("SELECT total_registrado FROM vendas WHERE id = ?",
                BigDecimal.class, id)).isEqualByComparingTo("9.00");

        banco.update("UPDATE produtos SET nome = ?, preco_venda = ?, versao = 1 WHERE id = ?",
                "Café especial", new BigDecimal("5.00"), cafe);
        mvc.perform(get(VENDAS + "/{id}", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dataOcorrencia").value(OCORRENCIA))
                .andExpect(jsonPath("$.horaOcorrencia").value(nullValue()))
                .andExpect(jsonPath("$.origem").value("ATENDIMENTO"))
                .andExpect(jsonPath("$.localizacao").value(nullValue()))
                .andExpect(jsonPath("$.formaPagamentoInformada").value(nullValue()))
                .andExpect(jsonPath("$.totalRegistrado").value(9.0))
                .andExpect(jsonPath("$.itens[0].produtoId").value(cafe.toString()))
                .andExpect(jsonPath("$.itens[0].nome").value("Café"))
                .andExpect(jsonPath("$.itens[0].diferenciador").value("Coado"))
                .andExpect(jsonPath("$.itens[0].precoUnitario").value(4.5))
                .andExpect(jsonPath("$.itens[0].custoUnitario").value(nullValue()));
    }

    @Test
    void somaCentavosDeVariosProdutosSemCriarRecebimento() throws Exception {
        UUID doce = produto(conta, "Doce", null, "0.10", BigDecimal.ZERO);
        UUID salgado = produto(conta, "Salgado", null, "0.29", null);
        String corpo = """
                {"ocorrencia":{"data":"%s"},"itens":[%s,%s],"formaPagamentoInformada":"PIX"}
                """.formatted(OCORRENCIA, item(doce, 3, 0), item(salgado, 2, 0));

        JsonNode venda = dados(registrar(novaChave(), corpo)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.itens", hasSize(2))));
        assertThat(venda.get("totalRegistrado").decimalValue()).isEqualByComparingTo("0.88");
        BigDecimal somaDosSubtotais = BigDecimal.ZERO;
        for (JsonNode linha : venda.get("itens")) {
            BigDecimal subtotal = linha.get("subtotal").decimalValue();
            if (linha.get("produtoId").stringValue().equals(doce.toString())) {
                assertThat(subtotal).isEqualByComparingTo("0.30");
                assertThat(linha.get("custoUnitario").decimalValue()).isEqualByComparingTo("0.00");
            } else {
                assertThat(linha.get("produtoId").stringValue()).isEqualTo(salgado.toString());
                assertThat(subtotal).isEqualByComparingTo("0.58");
                assertThat(linha.get("custoUnitario").isNull()).isTrue();
            }
            somaDosSubtotais = somaDosSubtotais.add(subtotal);
        }
        assertThat(somaDosSubtotais).isEqualByComparingTo("0.88");
        assertThat(banco.queryForObject("SELECT forma_pagamento_informada FROM vendas WHERE conta_id = ?",
                String.class, conta)).isEqualTo("PIX");
        assertThat(contarLinhasDaConta("recebimentos_informados")).isZero();
        assertThat(contarLinhasDaConta("obrigacoes_financeiras")).isZero();
    }

    @Test
    void rejeitaCarrinhoVazioEQuantidadeInvalida() throws Exception {
        UUID cafe = produto(conta, "Café", null, "4.50", null);
        registrar(novaChave(), corpo()).andExpect(status().isBadRequest());
        registrar(novaChave(), corpo(item(cafe, 0, 0))).andExpect(status().isBadRequest());
        registrar(novaChave(), corpo(item(cafe, -1, 0))).andExpect(status().isBadRequest());
        registrar(novaChave(), corpo("""
                {"produtoId":"%s","quantidade":1.5,"versaoProduto":0}
                """.formatted(cafe))).andExpect(status().isBadRequest());
        assertThat(contarLinhasDaConta("vendas")).isZero();
    }

    @Test
    void aplicaOContextoDaSessaoEMantemIndistinguivelUmProdutoAlheio() throws Exception {
        UUID outraConta = cenario.conta("Outro negócio");
        UUID produtoAlheio = produto(outraConta, "Exclusivo de outra conta", null, "123.45", null);
        JsonNode alheio = dados(registrar(novaChave(), corpo(item(produtoAlheio, 1, 0)))
                .andExpect(status().isNotFound()));
        JsonNode ausente = dados(registrar(novaChave(), corpo(item(UUID.randomUUID(), 1, 0)))
                .andExpect(status().isNotFound()));
        assertThat(alheio).isEqualTo(ausente);
        assertThat(contarLinhasDaConta("vendas")).isZero();
        mvc.perform(post(VENDAS).header("Idempotency-Key", novaChave())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo(item(produtoAlheio, 1, 0))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void pedeNovaConfirmacaoDepoisDeAlterarPrecoOuArquivarProduto() throws Exception {
        UUID cafe = produto(conta, "Café", null, "4.50", null);
        banco.update("UPDATE produtos SET preco_venda = ?, versao = 1 WHERE id = ?",
                new BigDecimal("5.00"), cafe);
        registrar(novaChave(), corpo(item(cafe, 2, 0)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("CATALOGO_ALTERADO"));
        assertThat(contarLinhasDaConta("vendas")).isZero();
        registrar(novaChave(), corpo(item(cafe, 2, 1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalRegistrado").value(10.0));

        // O teste compartilha uma transação, mas requisições HTTP reais têm contextos JPA separados.
        entidades.flush();
        entidades.clear();
        banco.update("UPDATE produtos SET arquivado_em = now(), versao = 2 WHERE id = ?", cafe);
        registrar(novaChave(), corpo(item(cafe, 2, 2)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("PRODUTO_ARQUIVADO"));
        assertThat(contarLinhasDaConta("vendas")).isEqualTo(1);
    }

    @Test
    void repeteOResultadoOriginalMesmoComMudancaNoCatalogo() throws Exception {
        UUID cafe = produto(conta, "Café", null, "4.50", null);
        String chave = novaChave();
        String corpo = corpo(item(cafe, 2, 0));
        JsonNode original = dados(registrar(chave, corpo).andExpect(status().isCreated()));

        banco.update("UPDATE produtos SET preco_venda = ?, versao = 1 WHERE id = ?",
                new BigDecimal("5.00"), cafe);
        registrar(chave, corpo(item(cafe, 1, 0)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("CHAVE_OPERACAO_CONFLITANTE"));
        JsonNode repetida = dados(registrar(chave, corpo).andExpect(status().isCreated())
                .andExpect(header().string("Location", VENDAS + "/" + original.get("id").stringValue())));
        assertThat(repetida).isEqualTo(original);
        assertThat(contarLinhasDaConta("vendas")).isEqualTo(1);
        assertThat(contarLinhasDaConta("operacoes_idempotentes")).isEqualTo(1);
        assertThat(contarLinhasDaConta("alteracoes_auditadas")).isEqualTo(1);
    }

    @Test
    void guardaLocalizacaoSomenteNaVendaAutorizadaERepeteSemDuplicar() throws Exception {
        UUID cafe = produto(conta, "Café", null, "4.50", null);
        String corpo = corpoLocalizado(cafe, "-20.12345", "10.54321", "19.6");
        String chave = novaChave();
        JsonNode primeira = dados(registrar(chave, corpo).andExpect(status().isCreated()));
        JsonNode repetida = dados(registrar(chave, corpo).andExpect(status().isCreated()));
        assertThat(repetida).isEqualTo(primeira);
        assertThat(contarLinhasDaConta("vendas")).isEqualTo(1);
        assertThat(primeira.has("localizacao")).isFalse();
        UUID id = UUID.fromString(primeira.get("id").stringValue());
        mvc.perform(get(VENDAS + "/{id}", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.localizacao.latitude").value(-20.12345))
                .andExpect(jsonPath("$.localizacao.longitude").value(10.54321))
                .andExpect(jsonPath("$.localizacao.precisaoMetros").value(19.6))
                .andExpect(jsonPath("$.localizacao.capturadaEm").value("2026-01-10T12:30:00Z"))
                .andExpect(jsonPath("$.localizacao.origem").value("DISPOSITIVO"));
        var outroToken = cenario.tokenComContaSelecionada(cenario.usuario("Outra pessoa"), cenario.conta("Outra loja"));
        mvc.perform(get(VENDAS + "/{id}", id).header("Authorization", "Bearer " + outroToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejeitaCoordenadasForaDoIntervaloTiposInvalidosEPrecisaoInsuficiente() throws Exception {
        UUID cafe = produto(conta, "Café", null, "4.50", null);
        registrar(novaChave(), corpoLocalizado(cafe, "91", "15", "12")).andExpect(status().isBadRequest());
        registrar(novaChave(), corpoLocalizado(cafe, "10", "-181", "12")).andExpect(status().isBadRequest());
        registrar(novaChave(), corpoLocalizado(cafe, "\"10\"", "15", "12")).andExpect(status().isBadRequest());
        registrar(novaChave(), corpoLocalizado(cafe, "10", "15", "1200")).andExpect(status().isBadRequest());
        assertThat(contarLinhasDaConta("vendas")).isZero();
    }

    private static String corpoLocalizado(UUID produto, String latitude, String longitude, String precisao) {
        return """
                {"ocorrencia":{"data":"%s"},"itens":[%s],"localizacao":{
                  "latitude":%s,"longitude":%s,"precisaoMetros":%s,"capturadaEm":"2026-01-10T12:30:00Z"
                }}
                """.formatted(OCORRENCIA, item(produto, 1, 0), latitude, longitude, precisao);
    }

    private int contarLinhasDaConta(String tabela) {
        return banco.queryForObject("SELECT count(*) FROM " + tabela + " WHERE conta_id = ?",
                Integer.class, conta);
    }

    private UUID produto(UUID contaProduto, String nome, String diferenciador, String preco, BigDecimal custo) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, nome, diferenciador, preco_venda, custo_unitario, criado_por_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, id, contaProduto, nome, diferenciador, new BigDecimal(preco), custo, autor);
        return id;
    }

    private ResultActions registrar(String chave, String corpo) throws Exception {
        return mvc.perform(post(VENDAS)
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", chave)
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo));
    }

    private JsonNode dados(ResultActions resposta) throws Exception {
        return json.readTree(resposta.andReturn().getResponse().getContentAsByteArray());
    }

    private static String novaChave() {
        return UUID.randomUUID().toString();
    }

    private static String corpo(String... itens) {
        return """
                {"ocorrencia":{"data":"%s"},"itens":[%s]}
                """.formatted(OCORRENCIA, String.join(",", itens));
    }

    private static String item(UUID id, long quantidade, long versao) {
        return """
                {"produtoId":"%s","quantidade":%d,"versaoProduto":%d}
                """.formatted(id, quantidade, versao);
    }
}
