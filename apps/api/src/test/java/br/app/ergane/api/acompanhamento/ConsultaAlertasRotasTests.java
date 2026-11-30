package br.app.ergane.api.acompanhamento;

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
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class ConsultaAlertasRotasTests {
    @Autowired private MockMvc mvc;
    @Autowired private JdbcTemplate banco;
    @Autowired private PasswordEncoder senhas;
    @Autowired private ObjectMapper json;

    private CenarioDeAcesso cenario;
    private UUID conta;
    private UUID usuario;
    private UUID produto;
    private String token;

    @BeforeEach
    void preparar() throws Exception {
        cenario = new CenarioDeAcesso(mvc, banco, senhas, json);
        conta = cenario.conta("Conta de alertas");
        usuario = cenario.usuario("Pessoa vendedora");
        token = cenario.tokenComContaSelecionada(usuario, conta);
        produto = UUID.randomUUID();
        banco.update("""
                INSERT INTO produtos (id, conta_id, nome, preco_venda, criado_por_id) VALUES (?, ?, 'Pão', 3, ?)
                """, produto, conta, usuario);
        banco.update("""
                INSERT INTO acompanhamentos_quantidade
                    (conta_id, produto_id, habilitado, saldo_referencia, limite_minimo, data_referencia)
                VALUES (?, ?, true, 2, 5, DATE '2026-01-10')
                """, conta, produto);
    }

    @Test
    void consultaJustificativaReferenciasEPeriodoSemRepetirEvento() throws Exception {
        assertThat(inserirEvento(conta)).isEqualTo(1);
        assertThat(inserirEvento(conta)).isZero();
        consultar(token).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.registros", hasSize(1)))
                .andExpect(jsonPath("$.registros[0].tipo").value("SALDO_MINIMO"))
                .andExpect(jsonPath("$.registros[0].motivo").isNotEmpty())
                .andExpect(jsonPath("$.registros[0].valorConsiderado").value(2))
                .andExpect(jsonPath("$.registros[0].limite").value(5))
                .andExpect(jsonPath("$.registros[0].referenciaId").value(produto.toString()))
                .andExpect(jsonPath("$.registros[0].inicio").value("2026-01-10"))
                .andExpect(jsonPath("$.registros[0].fim").value("2026-01-10"))
                .andExpect(jsonPath("$.registros[0].ocorridoEm").value("2026-01-10T10:00:00Z"))
                .andExpect(jsonPath("$.registros[0].atualidade").value("PENDENTE"))
                .andExpect(jsonPath("$.temMais").value(false));
    }

    @Test
    void naoExibeSaldoDesconhecidoOuEstoqueSemLimite() throws Exception {
        inserirEvento(conta);
        banco.update("UPDATE acompanhamentos_quantidade SET limite_minimo = NULL WHERE produto_id = ?", produto);
        consultar(token).andExpect(status().isOk()).andExpect(jsonPath("$.registros", hasSize(0)));
        banco.update("""
                UPDATE acompanhamentos_quantidade SET limite_minimo = 5, saldo_referencia = NULL WHERE produto_id = ?
                """, produto);
        consultar(token).andExpect(status().isOk()).andExpect(jsonPath("$.registros", hasSize(0)));
    }

    @Test
    void consultaMetaPersistidaComValoresEPeriodoDaAvaliacao() throws Exception {
        UUID meta = UUID.randomUUID();
        banco.update("""
                INSERT INTO metas_vendas (id, conta_id, inicio, fim, valor_alvo)
                VALUES (?, ?, DATE '2026-01-10', DATE '2026-01-10', 50)
                """, meta, conta);
        banco.update("""
                INSERT INTO eventos_aviso (conta_id, tipo, chave_deduplicacao, referencia_id, dados_justificativa)
                VALUES (?, 'META_ATINGIDA', 'meta-1', ?, '{
                  "totalConsiderado": 55.40, "valorAlvo": 50, "inicio": "2026-01-10", "fim": "2026-01-10",
                  "ocorridoEm": "2026-01-10T11:00:00Z"
                }'::jsonb)
                """, conta, meta);
        consultar(token).andExpect(status().isOk())
                .andExpect(jsonPath("$.registros", hasSize(1)))
                .andExpect(jsonPath("$.registros[0].tipo").value("META_ATINGIDA"))
                .andExpect(jsonPath("$.registros[0].referenciaId").value(meta.toString()))
                .andExpect(jsonPath("$.registros[0].valorConsiderado").value(55.4))
                .andExpect(jsonPath("$.registros[0].atualidade").value("REGISTRO_HISTORICO"));
        banco.update("UPDATE metas_vendas SET valor_alvo = 60 WHERE id = ?", meta);
        consultar(token).andExpect(status().isOk())
                .andExpect(jsonPath("$.registros[0].limite").value(50))
                .andExpect(jsonPath("$.registros[0].atualidade").value("DESATUALIZADO"));
    }

    @Test
    void respeitaPreferenciaEIsolaNegociosMesmoComReferenciaAlheia() throws Exception {
        inserirEvento(conta);
        var outraConta = cenario.conta("Outra conta");
        inserirEvento(outraConta);
        var outroToken = cenario.tokenComContaSelecionada(cenario.usuario("Outra pessoa"), outraConta);
        consultar(outroToken).andExpect(status().isOk()).andExpect(jsonPath("$.registros", hasSize(0)));
        banco.update("""
                INSERT INTO preferencias_notificacao (conta_id, usuario_id, tipo, canal, habilitada)
                VALUES (?, ?, 'SALDO_MINIMO', 'APLICATIVO', false)
                """, conta, usuario);
        consultar(token).andExpect(status().isOk()).andExpect(jsonPath("$.registros", hasSize(0)));
        mvc.perform(get("/api/alertas")).andExpect(status().isUnauthorized());
    }

    private ResultActions consultar(String acesso) throws Exception {
        return mvc.perform(get("/api/alertas").header("Authorization", "Bearer " + acesso));
    }

    private int inserirEvento(UUID contaEvento) {
        return banco.update("""
                INSERT INTO eventos_aviso (conta_id, tipo, chave_deduplicacao, referencia_id, dados_justificativa)
                VALUES (?, 'SALDO_MINIMO', 'saldo-1', ?, '{
                  "saldoConsiderado": 2, "limiteMinimo": 5, "inicio": "2026-01-10", "fim": "2026-01-10",
                  "ocorridoEm": "2026-01-10T10:00:00Z", "pendenteSincronizacao": true
                }'::jsonb)
                ON CONFLICT (conta_id, chave_deduplicacao) DO NOTHING
                """, contaEvento, produto);
    }
}
