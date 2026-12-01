package br.app.ergane.api.identidade;

import br.app.ergane.api.suporte.ChavesJwtDeTeste;
import jakarta.persistence.EntityManager;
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
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(ChavesJwtDeTeste.class)
@Transactional
class SessaoSelecaoContaTests {

    private static final String SENHA = "senha-de-teste";
    private static final String CONTA_ATUAL = "/api/sessoes/atual/conta";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate banco;
    @Autowired
    private EntityManager entidades;
    @Autowired
    private PasswordEncoder senhas;
    @Autowired
    private ObjectMapper json;

    @Test
    void restauraPreferenciaEmNovoLoginEPreservaSelecaoDeCadaSessao() throws Exception {
        UsuarioTeste ana = usuario("ana");
        UUID padaria = conta("Padaria");
        UUID mercearia = conta("Mercearia");
        vincular(ana, padaria);
        vincular(ana, mercearia);

        String primeiraSessao = login(ana);
        consultar(primeiraSessao).andExpect(jsonPath("$.contaId").value(nullValue()));
        selecionar(primeiraSessao, padaria).andExpect(status().isOk())
                .andExpect(jsonPath("$.contaId").value(padaria.toString()));
        entidades.flush();
        entidades.clear();

        String segundaSessao = login(ana);
        consultar(segundaSessao).andExpect(jsonPath("$.contaId").value(padaria.toString()));
        selecionar(segundaSessao, mercearia).andExpect(status().isOk());
        entidades.flush();
        entidades.clear();

        assertThat(banco.queryForObject("SELECT ultima_conta_id FROM usuarios WHERE id = ?", UUID.class,
                ana.id())).isEqualTo(mercearia);
        consultar(primeiraSessao).andExpect(jsonPath("$.contaId").value(padaria.toString()));
        consultar(segundaSessao).andExpect(jsonPath("$.contaId").value(mercearia.toString()));
        consultar(login(ana)).andExpect(jsonPath("$.contaId").value(mercearia.toString()));
    }

    @Test
    void recusaContaAlheiaEPreservaSelecaoAutorizada() throws Exception {
        UsuarioTeste ana = usuario("ana");
        UsuarioTeste bruno = usuario("bruno");
        UUID padaria = conta("Padaria");
        UUID cafeteria = conta("Cafeteria");
        vincular(ana, padaria);
        vincular(bruno, cafeteria);
        String token = login(ana);
        selecionar(token, padaria).andExpect(status().isOk());

        selecionar(token, cafeteria).andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        consultar(token).andExpect(jsonPath("$.contaId").value(padaria.toString()));
    }

    @Test
    void omiteSelecaoAposRevogacaoEDesconsideraPreferenciaNoNovoLogin() throws Exception {
        UsuarioTeste ana = usuario("ana");
        UUID padaria = conta("Padaria");
        UUID vinculo = vincular(ana, padaria);
        String token = login(ana);
        selecionar(token, padaria).andExpect(status().isOk());
        entidades.flush();
        entidades.clear();

        banco.update("UPDATE acessos_negocio SET ativo = false WHERE id = ?", vinculo);

        consultar(token).andExpect(jsonPath("$.contaId").value(nullValue()));
        consultar(login(ana)).andExpect(jsonPath("$.contaId").value(nullValue()));
    }

    @Test
    void autenticacaoDeCadaRequisicaoConfereVinculoEUsuarioAtivosNaMesmaConsulta() throws Exception {
        UsuarioTeste ana = usuario("ana");
        UUID padaria = conta("Padaria");
        UUID vinculo = vincular(ana, padaria);
        String token = login(ana);
        selecionar(token, padaria).andExpect(status().isOk());
        entidades.flush();
        entidades.clear();

        mvc.perform(get("/api/categorias").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        banco.update("UPDATE acessos_negocio SET ativo = false WHERE id = ?", vinculo);
        mvc.perform(get("/api/categorias").header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());

        banco.update("UPDATE acessos_negocio SET ativo = true WHERE id = ?", vinculo);
        banco.update("UPDATE usuarios SET ativo = false WHERE id = ?", ana.id());
        mvc.perform(get("/api/categorias").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void listaSomenteContasAcessiveisEmOrdemMesmoSemContaSelecionada() throws Exception {
        UsuarioTeste ana = usuario("ana");
        UsuarioTeste bruno = usuario("bruno");
        UUID quitanda = conta("Quitanda");
        UUID padaria = conta("Padaria");
        vincular(ana, quitanda, "ADMINISTRADOR");
        vincular(ana, padaria);
        UUID inativo = vincular(ana, conta("Armazem"));
        UUID contaInativa = conta("Cafeteria");
        vincular(ana, contaInativa);
        vincular(bruno, conta("Mercado"));
        banco.update("UPDATE acessos_negocio SET ativo = false WHERE id = ?", inativo);
        banco.update("UPDATE contas SET ativa = false WHERE id = ?", contaInativa);

        mvc.perform(get("/api/contas").header("Authorization", "Bearer " + login(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].contaId").value(padaria.toString()))
                .andExpect(jsonPath("$[0].nome").value("Padaria"))
                .andExpect(jsonPath("$[0].papel").value("FUNCIONARIO"))
                .andExpect(jsonPath("$[1].contaId").value(quitanda.toString()))
                .andExpect(jsonPath("$[1].papel").value("ADMINISTRADOR"));
    }

    @Test
    void consultaEAtualizaSomenteOProprioPerfilSemSelecionarConta() throws Exception {
        UsuarioTeste ana = usuario("ana");
        UsuarioTeste bruno = usuario("bruno");
        String token = login(ana);

        mvc.perform(get("/api/perfil")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/perfil").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuarioId").value(ana.id().toString()))
                .andExpect(jsonPath("$.nome").value("ana"))
                .andExpect(jsonPath("$.email").value(ana.email()))
                .andExpect(jsonPath("$.senhaHash").doesNotExist());

        alterarNome(token, "/api/perfil", "  ").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nome").isString());
        alterarNome(token, "/api/perfil", "a".repeat(101)).andExpect(status().isBadRequest());
        alterarNome(token, "/api/perfil", "  Ana Silva  ").andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Ana Silva"))
                .andExpect(jsonPath("$.email").value(ana.email()));

        entidades.flush();
        entidades.clear();
        mvc.perform(get("/api/perfil").header("Authorization", "Bearer " + login(ana)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.nome").value("Ana Silva"));
        mvc.perform(get("/api/perfil").header("Authorization", "Bearer " + login(bruno)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.nome").value("bruno"));
    }

    @Test
    void somenteProprietarioRenomeiaContaAtiva() throws Exception {
        UsuarioTeste proprietaria = usuario("proprietaria");
        UsuarioTeste admin = usuario("admin");
        UsuarioTeste funcionario = usuario("funcionario");
        UUID padaria = conta("Padaria");
        UUID mercearia = conta("Mercearia");
        vincular(proprietaria, padaria, "PROPRIETARIO");
        vincular(proprietaria, mercearia, "PROPRIETARIO");
        vincular(admin, padaria, "ADMINISTRADOR");
        vincular(funcionario, padaria);
        String tokenProprietaria = login(proprietaria);
        String tokenAdmin = login(admin);
        String tokenFuncionario = login(funcionario);
        String rota = "/api/contas/" + padaria;

        mvc.perform(get(rota).header("Authorization", "Bearer " + tokenProprietaria))
                .andExpect(status().isConflict());
        selecionar(tokenProprietaria, padaria).andExpect(status().isOk());
        selecionar(tokenAdmin, padaria).andExpect(status().isOk());
        selecionar(tokenFuncionario, padaria).andExpect(status().isOk());

        alterarNome(tokenAdmin, rota, "Nome de administrador").andExpect(status().isNotFound());
        alterarNome(tokenFuncionario, rota, "Nome de funcionário").andExpect(status().isNotFound());
        alterarNome(tokenProprietaria, "/api/contas/" + mercearia, "Outra conta").andExpect(status().isNotFound());
        alterarNome(tokenProprietaria, rota, "Padaria Nova").andExpect(status().isOk())
                .andExpect(jsonPath("$.contaId").value(padaria.toString()))
                .andExpect(jsonPath("$.nome").value("Padaria Nova"))
                .andExpect(jsonPath("$.papel").value("PROPRIETARIO"))
                .andExpect(jsonPath("$.fusoHorario").isString());

        entidades.flush();
        entidades.clear();
        mvc.perform(get(rota).header("Authorization", "Bearer " + tokenFuncionario))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Padaria Nova"))
                .andExpect(jsonPath("$.papel").value("FUNCIONARIO"));
        assertThat(banco.queryForObject("SELECT nome FROM contas WHERE id = ?", String.class, mercearia))
                .isEqualTo("Mercearia");
    }

    @Test
    void listaSomenteEquipeAtivaComPermissoesDoGestorDaContaSelecionada() throws Exception {
        UsuarioTeste proprietaria = usuario("proprietaria");
        UsuarioTeste admin = usuario("admin");
        UsuarioTeste funcionario = usuario("funcionario");
        UUID padaria = conta("Padaria");
        UUID mercearia = conta("Mercearia");
        UUID dona = vincular(proprietaria, padaria, "PROPRIETARIO");
        UUID administrador = vincular(admin, padaria, "ADMINISTRADOR");
        UUID atendente = vincular(funcionario, padaria);
        vincular(proprietaria, mercearia, "PROPRIETARIO");
        vincular(usuario("outra-conta"), mercearia);
        UUID inativo = vincular(usuario("inativo"), padaria);
        banco.update("UPDATE acessos_negocio SET ativo = false WHERE id = ?", inativo);
        String tokenProprietaria = login(proprietaria);
        String tokenAdmin = login(admin);
        String tokenFuncionario = login(funcionario);
        selecionar(tokenProprietaria, padaria).andExpect(status().isOk());
        selecionar(tokenAdmin, padaria).andExpect(status().isOk());
        selecionar(tokenFuncionario, padaria).andExpect(status().isOk());
        String equipe = "/api/contas/" + padaria + "/acessos";

        mvc.perform(get(equipe).header("Authorization", "Bearer " + tokenProprietaria))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].acessoId", containsInAnyOrder(
                        dona.toString(), administrador.toString(), atendente.toString())))
                .andExpect(jsonPath("$[?(@.podeRevogar == true)].acessoId",
                        containsInAnyOrder(administrador.toString(), atendente.toString())));
        mvc.perform(get(equipe).header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.podeRevogar == true)].acessoId",
                        containsInAnyOrder(atendente.toString())));
        mvc.perform(get(equipe).header("Authorization", "Bearer " + tokenFuncionario))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/contas/{id}/acessos", mercearia)
                        .header("Authorization", "Bearer " + tokenProprietaria))
                .andExpect(status().isNotFound());
    }

    @Test
    void revogaVinculosConformePapelESenhaPreservandoOutraConta() throws Exception {
        UsuarioTeste dona = usuario("dona");
        UsuarioTeste admin = usuario("admin");
        UsuarioTeste funcionario = usuario("funcionario");
        UUID padaria = conta("Padaria");
        UUID mercearia = conta("Mercearia");
        UUID vinculoDona = vincular(dona, padaria, "PROPRIETARIO");
        UUID vinculoAdmin = vincular(admin, padaria, "ADMINISTRADOR");
        UUID vinculoFuncionario = vincular(funcionario, padaria);
        vincular(funcionario, mercearia);
        UUID categoriaPadaria = categoria(padaria, "Pães");
        UUID categoriaMercearia = categoria(mercearia, "Cereais");
        String tokenDona = login(dona);
        String tokenAdmin = login(admin);
        String tokenFuncionario = login(funcionario);
        selecionar(tokenFuncionario, padaria).andExpect(status().isOk());
        consultarCategoria(tokenFuncionario, categoriaPadaria).andExpect(status().isOk());
        consultarCategoria(tokenFuncionario, categoriaMercearia).andExpect(status().isNotFound());

        revogarVinculo(tokenDona, mercearia, vinculoFuncionario, SENHA).andExpect(status().isNotFound());
        revogarVinculo(tokenAdmin, padaria, vinculoDona, SENHA).andExpect(status().isNotFound());
        revogarVinculo(tokenFuncionario, padaria, vinculoAdmin, SENHA).andExpect(status().isNotFound());
        revogarVinculo(tokenAdmin, padaria, vinculoFuncionario, "senha-incorreta")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("SENHA_CONFIRMACAO_INVALIDA"));
        assertThat(banco.queryForObject("SELECT ativo FROM acessos_negocio WHERE id = ?", Boolean.class,
                vinculoFuncionario)).isTrue();

        revogarVinculo(tokenAdmin, padaria, vinculoFuncionario, SENHA).andExpect(status().isNoContent());
        revogarVinculo(tokenDona, padaria, vinculoAdmin, SENHA).andExpect(status().isNoContent());
        consultar(tokenFuncionario).andExpect(jsonPath("$.contaId").value(nullValue()));
        selecionar(tokenFuncionario, mercearia).andExpect(status().isOk());
        consultarCategoria(tokenFuncionario, categoriaPadaria).andExpect(status().isNotFound());
        consultarCategoria(tokenFuncionario, categoriaMercearia).andExpect(status().isOk());
    }

    @Test
    void cadastraUsuarioEPreservaContratoDeValidacaoHttp() throws Exception {
        String email = "cadastro-" + UUID.randomUUID() + "@example.test";
        mvc.perform(postPublico("/api/cadastros")
                        .content("""
                                {"nome":"Ana","email":"%s"}
                                """.formatted(email)))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.campos.senha").isString());
        var resposta = mvc.perform(postPublico("/api/cadastros")
                        .content("""
                                {"nome":"Ana","email":"%s","senha":"%s","nomeConta":"Padaria"}
                                """.formatted(email, SENHA)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.conta.papel").value("PROPRIETARIO"))
                .andReturn().getResponse();
        String usuarioId = json.readTree(resposta.getContentAsString()).get("usuarioId").stringValue();
        assertThat(resposta.getHeader("Location")).isEqualTo("/api/cadastros/" + usuarioId);
        login(new UsuarioTeste(UUID.fromString(usuarioId), email));
        mvc.perform(postPublico("/api/sessoes").content("{"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }

    @Test
    void bloqueiaTentativasRepetidasAteComSenhaCorreta() throws Exception {
        UsuarioTeste ana = usuario("ana");
        for (int tentativa = 0; tentativa < 4; tentativa++) {
            autenticar(ana, "senha-incorreta").andExpect(status().isUnauthorized())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        }
        autenticar(ana, "senha-incorreta").andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", matchesPattern("[1-9][0-9]*")));
        autenticar(ana, SENHA).andExpect(status().isTooManyRequests());
    }

    @Test
    void rotacionaCredenciaisERejeitaSessaoExpirada() throws Exception {
        JsonNode credenciais = credenciais(usuario("ana"));
        String acessoAnterior = credenciais.get("accessToken").stringValue();
        String refreshAnterior = credenciais.get("refreshToken").stringValue();
        JsonNode atual = json.readTree(renovar(refreshAnterior).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        String sessaoId = credenciais.get("sessaoId").stringValue();
        String novoAcesso = atual.get("accessToken").stringValue();
        String novoRefresh = atual.get("refreshToken").stringValue();
        assertThat(atual.get("sessaoId").stringValue()).isEqualTo(sessaoId);
        assertThat(novoAcesso).isNotEqualTo(acessoAnterior);
        assertThat(novoRefresh).isNotEqualTo(refreshAnterior);
        renovar(refreshAnterior).andExpect(status().isUnauthorized());
        mvc.perform(get(CONTA_ATUAL).header("Authorization", "Bearer " + acessoAnterior))
                .andExpect(status().isUnauthorized());
        consultar(novoAcesso);

        entidades.flush();
        entidades.clear();
        banco.update("""
                UPDATE sessoes SET criado_em = now() - interval '2 days',
                   expira_em = now() - interval '1 day' WHERE id = ?
                """, UUID.fromString(sessaoId));
        mvc.perform(get(CONTA_ATUAL).header("Authorization", "Bearer " + novoAcesso))
                .andExpect(status().isUnauthorized());
        renovar(novoRefresh).andExpect(status().isUnauthorized());
    }

    @Test
    void listaSessoesPropriasERevogaUmaOuTodasComConfirmacao() throws Exception {
        UsuarioTeste ana = usuario("ana");
        String token = login(ana);
        JsonNode outraSessao = credenciais(ana);
        JsonNode sessaoAlheia = credenciais(usuario("bruno"));
        String outraSessaoId = outraSessao.get("sessaoId").stringValue();
        mvc.perform(get("/api/sessoes").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
        confirmarRevogacao(token, "/api/sessoes/" + sessaoAlheia.get("sessaoId").stringValue() + "/revogar",
                SENHA).andExpect(status().isNotFound());
        confirmarRevogacao(token, "/api/sessoes/" + outraSessaoId + "/revogar", "senha-incorreta")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("SENHA_CONFIRMACAO_INVALIDA"));
        confirmarRevogacao(token, "/api/sessoes/" + outraSessaoId + "/revogar", SENHA)
                .andExpect(status().isOk());
        renovar(outraSessao.get("refreshToken").stringValue()).andExpect(status().isUnauthorized());
        confirmarRevogacao(token, "/api/sessoes/revogar-todas", SENHA)
                .andExpect(status().isOk()).andExpect(jsonPath("$.sessoesRevogadas").value(1));
        mvc.perform(get("/api/sessoes").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
        consultar(sessaoAlheia.get("accessToken").stringValue());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void permiteUmaUnicaRenovacaoConcorrenteDoMesmoToken() throws Exception {
        UsuarioTeste ana = usuario("ana");
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            String refresh = credenciais(ana).get("refreshToken").stringValue();
            var prontos = new CountDownLatch(2);
            var iniciar = new CountDownLatch(1);
            Callable<Integer> tentativa = () -> {
                prontos.countDown();
                if (!iniciar.await(10, TimeUnit.SECONDS)) {
                    throw new IllegalStateException("A renovação concorrente não iniciou.");
                }
                return renovar(refresh).andReturn().getResponse().getStatus();
            };
            var primeira = executor.submit(tentativa);
            var segunda = executor.submit(tentativa);
            boolean prontas = prontos.await(10, TimeUnit.SECONDS);
            iniciar.countDown();
            assertThat(prontas).isTrue();
            assertThat(List.of(primeira.get(10, TimeUnit.SECONDS), segunda.get(10, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(200, 401);
        } finally {
            banco.update("DELETE FROM sessoes WHERE usuario_id = ?", ana.id());
            banco.update("DELETE FROM tentativas_login WHERE email_normalizado = ?", ana.email());
            banco.update("DELETE FROM usuarios WHERE id = ?", ana.id());
        }
    }

    private UsuarioTeste usuario(String nome) {
        UUID id = UUID.randomUUID();
        String email = nome + "-" + id + "@example.test";
        banco.update("INSERT INTO usuarios (id, nome, email, senha_hash) VALUES (?, ?, ?, ?)",
                id, nome, email, senhas.encode(SENHA));
        return new UsuarioTeste(id, email);
    }

    private UUID conta(String nome) {
        UUID id = UUID.randomUUID();
        banco.update("INSERT INTO contas (id, nome) VALUES (?, ?)", id, nome);
        return id;
    }

    private UUID vincular(UsuarioTeste usuario, UUID contaId) {
        return vincular(usuario, contaId, "FUNCIONARIO");
    }

    private UUID vincular(UsuarioTeste usuario, UUID contaId, String papel) {
        UUID id = UUID.randomUUID();
        banco.update("INSERT INTO acessos_negocio (id, usuario_id, conta_id, papel) VALUES (?, ?, ?, ?)",
                id, usuario.id(), contaId, papel);
        return id;
    }

    private UUID categoria(UUID contaId, String nome) {
        UUID id = UUID.randomUUID();
        banco.update("INSERT INTO categorias (id, conta_id, nome) VALUES (?, ?, ?)", id, contaId, nome);
        return id;
    }

    private String login(UsuarioTeste usuario) throws Exception {
        return credenciais(usuario).get("accessToken").stringValue();
    }

    private JsonNode credenciais(UsuarioTeste usuario) throws Exception {
        String corpo = autenticar(usuario, SENHA)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(corpo);
    }

    private ResultActions autenticar(UsuarioTeste usuario, String senha) throws Exception {
        return mvc.perform(postPublico("/api/sessoes")
                .content("""
                        {"email":"%s","senha":"%s"}
                        """.formatted(usuario.email(), senha)));
    }

    private ResultActions renovar(String refresh) throws Exception {
        return mvc.perform(postPublico("/api/sessoes/renovacoes")
                .content("""
                        {"refreshToken":"%s"}
                        """.formatted(refresh)));
    }

    private MockHttpServletRequestBuilder postPublico(String rota) {
        return post(rota).servletPath(rota).contentType(MediaType.APPLICATION_JSON);
    }

    private ResultActions confirmarRevogacao(String token, String rota, String senha) throws Exception {
        return mvc.perform(post(rota).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"senha":"%s"}
                        """.formatted(senha)));
    }

    private ResultActions alterarNome(String token, String rota, String nome) throws Exception {
        return mvc.perform(put(rota).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("nome", nome))));
    }

    private ResultActions selecionar(String token, UUID contaId) throws Exception {
        return mvc.perform(put(CONTA_ATUAL).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"contaId":"%s"}
                        """.formatted(contaId)));
    }

    private ResultActions consultar(String token) throws Exception {
        return mvc.perform(get(CONTA_ATUAL).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    private ResultActions consultarCategoria(String token, UUID id) throws Exception {
        return mvc.perform(get("/api/categorias/{id}", id).header("Authorization", "Bearer " + token));
    }

    private ResultActions revogarVinculo(String token, UUID contaId, UUID acessoId, String senha) throws Exception {
        return mvc.perform(post("/api/contas/{contaId}/acessos/{acessoId}/revogar", contaId, acessoId)
                .header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"senha":"%s"}
                        """.formatted(senha)));
    }

    private record UsuarioTeste(UUID id, String email) {
    }
}
