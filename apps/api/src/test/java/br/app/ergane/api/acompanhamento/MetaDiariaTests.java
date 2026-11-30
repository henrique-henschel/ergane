package br.app.ergane.api.acompanhamento;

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
import java.time.ZoneId;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class MetaDiariaTests {

    private static final String ROTA = "/api/vendas/metas/diaria";
    private static final String FUSO = "Pacific/Honolulu";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate banco;
    @Autowired
    private PasswordEncoder senhas;
    @Autowired
    private ObjectMapper json;

    private CenarioDeAcesso cenario;
    private UUID conta;
    private UUID usuario;
    private String token;
    private LocalDate hoje;

    @BeforeEach
    void selecionarConta() throws Exception {
        cenario = new CenarioDeAcesso(mvc, banco, senhas, json);
        conta = cenario.conta("Negócio da meta");
        banco.update("UPDATE contas SET fuso_horario = ? WHERE id = ?", FUSO, conta);
        usuario = cenario.usuario("Proprietário");
        token = tokenComPapel(usuario, conta, "PROPRIETARIO");
        hoje = LocalDate.now(ZoneId.of(FUSO));
    }

    @Test
    void criaConsultaEAtualizaMetaComVersao() throws Exception {
        consultar(token).andExpect(status().isOk())
                .andExpect(jsonPath("$.data").value(hoje.toString()))
                .andExpect(jsonPath("$.fusoHorario").value(FUSO))
                .andExpect(jsonPath("$.valorAlvo").isEmpty())
                .andExpect(jsonPath("$.valorRealizado").value(0));

        salvar(token, hoje, "230.50", "null").andExpect(status().isOk())
                .andExpect(jsonPath("$.valorAlvo").value(230.50))
                .andExpect(jsonPath("$.versao").value(0));
        salvar(token, hoje, "300.00", "0").andExpect(status().isOk())
                .andExpect(jsonPath("$.versao").value(1));
        salvar(token, hoje, "250.00", "0").andExpect(status().isConflict());
        consultar(token).andExpect(jsonPath("$.valorAlvo").value(300.00));
    }

    @Test
    void validaValorEImpedeAlterarUmDiaEncerrado() throws Exception {
        mvc.perform(get(ROTA)).andExpect(status().isUnauthorized());
        String semContaSelecionada = cenario.login(cenario.usuario("Sem conta selecionada"));
        consultar(semContaSelecionada).andExpect(status().isConflict());

        salvar(token, hoje, "0", "null").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.valorAlvo").isString());
        salvar(token, hoje, "23.123", "null").andExpect(status().isBadRequest());
        salvar(token, hoje.minusDays(1), "200", "null").andExpect(status().isConflict());
        consultar(token).andExpect(jsonPath("$.valorAlvo").isEmpty());
    }

    @Test
    void permiteConsultaAoFuncionarioEIsolaMetaEProgressoPorConta() throws Exception {
        UUID outroUsuario = cenario.usuario("Administrador");
        UUID outraConta = cenario.conta("Outro negócio");
        banco.update("UPDATE contas SET fuso_horario = ? WHERE id = ?", FUSO, outraConta);
        String outroToken = tokenComPapel(outroUsuario, outraConta, "ADMINISTRADOR");
        salvar(outroToken, hoje, "500", "null").andExpect(status().isOk());

        UUID vendaValida = inserirVenda(conta, usuario, hoje, "VALIDA", "40.50");
        inserirVenda(conta, usuario, hoje, "CANCELADA", "90.00");
        inserirVenda(conta, usuario, hoje.minusDays(1), "VALIDA", "100.00");
        inserirVenda(outraConta, outroUsuario, hoje, "VALIDA", "150.00");
        inserirRecebimento(vendaValida);

        salvar(token, hoje, "250", "null").andExpect(status().isOk())
                .andExpect(jsonPath("$.valorRealizado").value(40.50));

        String funcionario = cenario.tokenComContaSelecionada(cenario.usuario("Funcionário"), conta);
        consultar(funcionario).andExpect(status().isOk())
                .andExpect(jsonPath("$.valorAlvo").value(250))
                .andExpect(jsonPath("$.valorRealizado").value(40.50));
        salvar(funcionario, hoje, "350", "0").andExpect(status().isNotFound());
        consultar(outroToken).andExpect(jsonPath("$.valorAlvo").value(500))
                .andExpect(jsonPath("$.valorRealizado").value(150));
    }

    private ResultActions consultar(String token) throws Exception {
        return mvc.perform(get(ROTA).header("Authorization", "Bearer " + token));
    }

    private ResultActions salvar(String token, LocalDate data, String valor, String versao) throws Exception {
        return mvc.perform(put(ROTA).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"data":"%s","valorAlvo":%s,"versao":%s}
                        """.formatted(data, valor, versao)));
    }

    private String tokenComPapel(UUID usuarioId, UUID contaId, String papel) throws Exception {
        banco.update("INSERT INTO acessos_negocio (id, usuario_id, conta_id, papel) VALUES (?, ?, ?, ?)",
                UUID.randomUUID(), usuarioId, contaId, papel);
        String credencial = cenario.login(usuarioId);
        cenario.selecionar(credencial, contaId);
        return credencial;
    }

    private UUID inserirVenda(UUID contaId, UUID autor, LocalDate data, String situacao, String valor) {
        UUID id = UUID.randomUUID();
        banco.update("""
                INSERT INTO vendas (id, conta_id, autor_id, ocorrencia_data, origem, situacao, total_registrado)
                VALUES (?, ?, ?, ?, 'ATENDIMENTO', ?, ?)
                """, id, contaId, autor, data, situacao, new BigDecimal(valor));
        return id;
    }

    private void inserirRecebimento(UUID venda) {
        UUID obrigacao = UUID.randomUUID();
        banco.update("""
                INSERT INTO obrigacoes_financeiras (id, conta_id, venda_id, valor_devido_vigente)
                VALUES (?, ?, ?, 40.50)
                """, obrigacao, conta, venda);
        banco.update("""
                INSERT INTO recebimentos_informados (conta_id, obrigacao_id, autor_id, valor, ocorrencia_data)
                VALUES (?, ?, ?, 40.50, ?)
                """, conta, obrigacao, usuario, hoje);
    }
}
