package br.app.ergane.api.operacao.service;

import br.app.ergane.api.catalogo.model.Produto;
import br.app.ergane.api.catalogo.service.ProdutoService;
import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.operacao.dto.AlterarSituacaoEncomendaRequest;
import br.app.ergane.api.operacao.dto.CadastrarEncomendaRequest;
import br.app.ergane.api.operacao.dto.CancelarEncomendaRequest;
import br.app.ergane.api.operacao.dto.ConcluirEncomendaRequest;
import br.app.ergane.api.operacao.dto.EditarEncomendaRequest;
import br.app.ergane.api.operacao.dto.ItemEncomendaRequest;
import br.app.ergane.api.operacao.model.Encomenda;
import br.app.ergane.api.operacao.model.SituacaoEncomenda;
import br.app.ergane.api.operacao.repository.EncomendaRepository;
import br.app.ergane.api.vendas.registro.dto.VendaRegistradaResponse;
import br.app.ergane.api.vendas.registro.service.RegistrarVendaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class EncomendaServiceTest {

    private static final UUID CONTA_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final UUID AUTOR_ID = UUID.fromString("00000000-0000-0000-0000-000000000002");
    private static final UUID OUTRA_CONTA_ID = UUID.fromString("00000000-0000-0000-0000-000000000099");

    @Mock
    private EncomendaRepository encomendaRepository;

    @Mock
    private ContextoConta contextoConta;

    @Mock
    private ProdutoService produtoService;

    @Mock
    private RegistrarVendaService registrarVendaService;

    private EncomendaService encomendaService;

    @BeforeEach
    void setUp() {
        encomendaService = new EncomendaService(encomendaRepository, contextoConta, produtoService,
                null, null, null, registrarVendaService);
        when(contextoConta.getContaId()).thenReturn(CONTA_ID);
    }

    // ─── CA1: pode cadastrar apenas com descrição, sem itens de catálogo ─────

    @Test
    @DisplayName("CA1: Deve cadastrar encomenda com descrição, referência, total e data sem itens de catálogo")
    void ca1_deveCadastrarComDescricaoSemItens() {
        var request = new CadastrarEncomendaRequest(
                null,
                "Maria",
                null,
                "Bolo de aniversário",
                new BigDecimal("100.00"),
                LocalDate.now().plusDays(7),
                null
        );

        var encomendaSalva = encomendaFake(CONTA_ID);
        when(encomendaRepository.save(any())).thenReturn(encomendaSalva);

        var resultado = encomendaService.cadastrar(request, AUTOR_ID);

        assertThat(resultado).isNotNull();
        assertThat(resultado.getSituacao()).isEqualTo(SituacaoEncomenda.ABERTA);
        verify(encomendaRepository).save(any(Encomenda.class));
    }

    @Test
    @DisplayName("CA1: Deve cadastrar encomenda com itens e sem descrição livre")
    void ca1_deveCadastrarComItensSemDescricaoLivre() {
        var item = new ItemEncomendaRequest(null, "Bolo red velvet", new BigDecimal("1.000"), new BigDecimal("80.00"));
        var request = new CadastrarEncomendaRequest(
                null,
                "João",
                "11999990000",
                null,
                new BigDecimal("80.00"),
                LocalDate.now().plusDays(3),
                List.of(item)
        );

        when(encomendaRepository.save(any())).thenReturn(encomendaFake(CONTA_ID));

        var resultado = encomendaService.cadastrar(request, AUTOR_ID);

        assertThat(resultado).isNotNull();
        verify(encomendaRepository).save(any(Encomenda.class));
    }

    // ─── CA2: sem sinal não cria venda nem recebimento ───────────────────────

    @Test
    @DisplayName("CA2: Encomenda criada deve ter situação ABERTA e vendaGeradaId nulo")
    void ca2_encomendaDeveTerSituacaoAberta() {
        var request = new CadastrarEncomendaRequest(
                null, "Ana", null, "Torta de morango",
                new BigDecimal("150.00"), LocalDate.now().plusDays(5), null
        );

        var encomendaSalva = encomendaFake(CONTA_ID);
        when(encomendaRepository.save(any())).thenReturn(encomendaSalva);

        var resultado = encomendaService.cadastrar(request, AUTOR_ID);

        assertThat(resultado.getSituacao()).isEqualTo(SituacaoEncomenda.ABERTA);
        assertThat(resultado.getVendaGeradaId()).isNull();
    }

    // ─── CA3: idempotência por operacaoId ────────────────────────────────────

    @Test
    @DisplayName("CA3: Duplo envio com mesmo operacaoId deve retornar encomenda existente sem criar nova")
    void ca3_deveRetornarEncomendaExistenteNoReenvio() {
        UUID operacaoId = UUID.randomUUID();
        var encomendaExistente = encomendaFake(CONTA_ID);
        when(encomendaRepository.findById(operacaoId)).thenReturn(Optional.of(encomendaExistente));

        var request = new CadastrarEncomendaRequest(
                operacaoId, "Pedro", null, "Cheesecake",
                new BigDecimal("200.00"), LocalDate.now().plusDays(10), null
        );

        var resultado = encomendaService.cadastrar(request, AUTOR_ID);

        assertThat(resultado).isSameAs(encomendaExistente);
        verify(encomendaRepository, never()).save(any());
    }

    @Test
    @DisplayName("CA3: operacaoId de outra conta deve lançar RecursoNaoEncontradoException (RT01)")
    void ca3_operacaoIdDeOutraContaDeveLancarNaoEncontrado() {
        UUID operacaoId = UUID.randomUUID();
        var encomendaOutraConta = encomendaFake(OUTRA_CONTA_ID);
        when(encomendaRepository.findById(operacaoId)).thenReturn(Optional.of(encomendaOutraConta));

        var request = new CadastrarEncomendaRequest(
                operacaoId, "Pedro", null, "Cheesecake",
                new BigDecimal("200.00"), LocalDate.now().plusDays(10), null
        );

        assertThatThrownBy(() -> encomendaService.cadastrar(request, AUTOR_ID))
                .isInstanceOf(RecursoNaoEncontradoException.class);

        verify(encomendaRepository, never()).save(any());
    }

    // ─── Validações ──────────────────────────────────────────────────────────

    @Test
    @DisplayName("Deve rejeitar quando nem descrição nem itens forem fornecidos")
    void deveRejeitarSemDescricaoEItens() {
        var request = new CadastrarEncomendaRequest(
                null, "Carlos", null, null,
                new BigDecimal("100.00"), LocalDate.now().plusDays(2), List.of()
        );

        assertThatThrownBy(() -> encomendaService.cadastrar(request, AUTOR_ID))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("descrição ou pelo menos um item");

        verify(encomendaRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve rejeitar totalCombinado com mais de 2 casas decimais")
    void deveRejeitarTotalComMaisDeDuasCasas() {
        var request = new CadastrarEncomendaRequest(
                null, "Laura", null, "Encomenda inválida",
                new BigDecimal("100.001"), LocalDate.now().plusDays(2), null
        );

        assertThatThrownBy(() -> encomendaService.cadastrar(request, AUTOR_ID))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("2 casas decimais");

        verify(encomendaRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve isolar encomendas por conta: buscar de outra conta retorna 404")
    void deveBuscarEncomendaIsoladaPorConta() {
        UUID id = UUID.randomUUID();
        when(encomendaRepository.findByContaIdAndId(CONTA_ID, id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> encomendaService.buscar(id))
                .isInstanceOf(RecursoNaoEncontradoException.class);
    }

    // ─── UC16: Editar encomenda ──────────────────────────────────────────────

    @Test
    @DisplayName("UC16: Deve editar encomenda aberta com versão válida")
    void uc16_deveEditarEncomendaAberta() {
        UUID id = UUID.randomUUID();
        Encomenda encomenda = encomendaFake(CONTA_ID);
        when(encomendaRepository.findByContaIdAndId(CONTA_ID, id)).thenReturn(Optional.of(encomenda));

        var request = new EditarEncomendaRequest(
                "Maria Editada",
                "11999990000",
                "Bolo editado",
                new BigDecimal("130.00"),
                LocalDate.now().plusDays(10),
                null,
                null
        );

        var resultado = encomendaService.editar(id, request, null, AUTOR_ID);

        assertThat(resultado.referenciaPedido()).isEqualTo("Maria Editada");
        assertThat(resultado.totalCombinado()).isEqualByComparingTo("130.00");
        verify(encomendaRepository).saveAndFlush(encomenda);
    }

    @Test
    @DisplayName("UC16: Deve rejeitar edição de encomenda cancelada ou já entregue")
    void uc16_deveRejeitarEdicaoDeCanceladaOuEntregue() {
        UUID id = UUID.randomUUID();
        Encomenda cancelada = encomendaFake(CONTA_ID);
        cancelada.cancelar();
        when(encomendaRepository.findByContaIdAndId(CONTA_ID, id)).thenReturn(Optional.of(cancelada));

        var request = new EditarEncomendaRequest(
                "Maria", null, "Bolo", new BigDecimal("100.00"), LocalDate.now().plusDays(5), null, null);

        assertThatThrownBy(() -> encomendaService.editar(id, request, null, AUTOR_ID))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("cancelada");
    }

    // ─── UC17: Atualizar andamento da encomenda ──────────────────────────────

    @Test
    @DisplayName("UC17: Deve permitir transição sequencial ABERTA -> EM_PREPARACAO -> PRONTA e bloquear pulo ou regressão")
    void uc17_deveValidarTransicoesDeAndamento() {
        UUID id = UUID.randomUUID();
        Encomenda encomenda = encomendaFake(CONTA_ID);
        when(encomendaRepository.findByContaIdAndId(CONTA_ID, id)).thenReturn(Optional.of(encomenda));

        // Bloqueia pulo direto ABERTA -> PRONTA
        assertThatThrownBy(() -> encomendaService.atualizarSituacao(
                id, new AlterarSituacaoEncomendaRequest("PRONTA", null), null, AUTOR_ID))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("Transição de situação não permitida");

        var paraPreparacao = encomendaService.atualizarSituacao(
                id, new AlterarSituacaoEncomendaRequest("EM_PREPARACAO", null), null, AUTOR_ID);
        assertThat(paraPreparacao.situacao()).isEqualTo("EM_PREPARACAO");
        assertThat(paraPreparacao.proximasSituacoesPermitidas()).containsExactly("PRONTA");

        assertThatThrownBy(() -> encomendaService.atualizarSituacao(
                id, new AlterarSituacaoEncomendaRequest("ABERTA", null), null, AUTOR_ID))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("Transição de situação não permitida");
    }

    // ─── UC19: Cancelar encomenda ────────────────────────────────────────────

    @Test
    @DisplayName("UC19: Deve cancelar encomenda ativa e retornar idempotente quando já cancelada")
    void uc19_deveCancelarERetornarIdempotente() {
        UUID id = UUID.randomUUID();
        Encomenda encomenda = encomendaFake(CONTA_ID);
        when(encomendaRepository.findByContaIdAndId(CONTA_ID, id)).thenReturn(Optional.of(encomenda));

        var cancelada = encomendaService.cancelar(
                id, new CancelarEncomendaRequest(null, "Desistência", true), null, AUTOR_ID);
        assertThat(cancelada.situacao()).isEqualTo("CANCELADA");

        var repetida = encomendaService.cancelar(
                id, new CancelarEncomendaRequest(null, "Repetição", true), null, AUTOR_ID);
        assertThat(repetida.situacao()).isEqualTo("CANCELADA");
    }

    // ─── UC18: Concluir encomenda e vincular venda ───────────────────────────

    @Test
    @DisplayName("UC18: Deve concluir encomenda delegando ao RegistrarVendaService e não duplicar na repetição")
    void uc18_deveConcluirEVincularVendaSemDuplicar() {
        UUID id = UUID.randomUUID();
        Encomenda encomenda = encomendaFake(CONTA_ID);
        when(encomendaRepository.findByContaIdAndId(CONTA_ID, id)).thenReturn(Optional.of(encomenda));

        UUID vendaId = UUID.randomUUID();
        VendaRegistradaResponse vendaRegistrada = new VendaRegistradaResponse(
                vendaId, new BigDecimal("100.00"), br.app.ergane.api.operacao.model.SituacaoVenda.VALIDA, 0L, List.of());
        when(registrarVendaService.registrarDeEncomenda(any(), any(), any(), any(), any(), any()))
                .thenReturn(vendaRegistrada);

        var req = new ConcluirEncomendaRequest(
                null,
                new ConcluirEncomendaRequest.OcorrenciaRequest(LocalDate.now(), null, null),
                null
        );

        var concluida = encomendaService.concluir(id, req, null, AUTOR_ID);
        assertThat(concluida.situacao()).isEqualTo("ENTREGUE");
        assertThat(concluida.vendaGeradaId()).isEqualTo(vendaId);
        verify(registrarVendaService, times(1)).registrarDeEncomenda(any(), any(), any(), any(), any(), any());

        // Repetição não cria nova venda
        var repetida = encomendaService.concluir(id, req, null, AUTOR_ID);
        assertThat(repetida.vendaGeradaId()).isEqualTo(vendaId);
        verify(registrarVendaService, times(1)).registrarDeEncomenda(any(), any(), any(), any(), any(), any());
    }

    // ─── Utilitário ──────────────────────────────────────────────────────────

    private Encomenda encomendaFake(UUID contaId) {
        return new Encomenda(
                contaId,
                AUTOR_ID,
                "Ref-001",
                null,
                "Descrição",
                new BigDecimal("100.00"),
                LocalDate.now().plusDays(7),
                SituacaoEncomenda.ABERTA,
                List.of()
        );
    }

}
