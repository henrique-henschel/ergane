package br.app.ergane.api.vendas.consulta.repository;

import br.app.ergane.api.vendas.consulta.dto.ConsultaVendasFiltro;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Integração do SQL com PostgreSQL/Flyway, como no CI da API. */
@SpringBootTest
@Transactional
class ConsultaVendasRepositoryTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ConsultaVendasRepository repository;

    private UUID contaA;
    private UUID contaB;
    private UUID usuarioA;
    private UUID usuarioB;
    private UUID produtoA;
    private UUID produtoB;
    private UUID vendaComItem;
    private UUID vendaAgregada;

    @BeforeEach
    void prepararDados() {
        contaA = UUID.randomUUID();
        contaB = UUID.randomUUID();
        usuarioA = UUID.randomUUID();
        usuarioB = UUID.randomUUID();
        produtoA = UUID.randomUUID();
        produtoB = UUID.randomUUID();
        vendaComItem = UUID.randomUUID();
        vendaAgregada = UUID.randomUUID();

        inserirConta(contaA, "Conta A");
        inserirConta(contaB, "Conta B");
        inserirUsuario(usuarioA);
        inserirUsuario(usuarioB);
        inserirProduto(produtoA, contaA, usuarioA, new BigDecimal("7.50"));
        inserirProduto(produtoB, contaB, usuarioB, new BigDecimal("99.00"));

        inserirVenda(vendaComItem, contaA, usuarioA, LocalDate.of(2026, 11, 20),
                LocalTime.of(14, 30), "VALIDA", "ATENDIMENTO",
                new BigDecimal("15.00"), "PIX");
        inserirItem(vendaComItem, produtoA, new BigDecimal("7.50"));
        // A migration atual permite esta referência; a consulta precisa mantê-la isolada.
        inserirItem(vendaComItem, produtoB, new BigDecimal("99.00"));

        inserirVenda(vendaAgregada, contaA, usuarioA, LocalDate.of(2026, 11, 21),
                LocalTime.of(15, 0), "VALIDA", "COMPLEMENTO",
                new BigDecimal("40.00"), null);

        // O catálogo mudou; o snapshot histórico deve permanecer igual.
        jdbcTemplate.update("update produtos set preco_venda = ? where id = ?",
                new BigDecimal("15.00"), produtoA);
    }

    @Test
    void combinaFiltrosEProdutoNaoIncluiVendaAgregada() {
        var filtro = new ConsultaVendasFiltro(
                LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30),
                "ATENDIMENTO", "VALIDA", produtoA, "PIX", 0, 20);

        var pagina = repository.consultar(contaA, filtro);

        assertEquals(1, pagina.totalRegistros());
        assertEquals(1, pagina.registros().size());
        assertEquals(vendaComItem, pagina.registros().get(0).id());
        assertTrue(pagina.registros().get(0).detalhada());
        var produtoDeOutraConta = new ConsultaVendasFiltro(
                LocalDate.of(2026, 11, 20), LocalDate.of(2026, 11, 20),
                null, null, produtoB, null, 0, 20);
        assertEquals(0, repository.consultar(contaA, produtoDeOutraConta).totalRegistros());
    }

    @Test
    void detalheMantemSnapshotEIsolaConta() {
        var detalhe = repository.buscarDetalhe(contaA, vendaComItem).orElseThrow();
        var itens = repository.listarItens(contaA, vendaComItem);

        assertEquals(new BigDecimal("15.00"), detalhe.totalRegistrado());
        assertEquals(1, itens.size());
        assertEquals(produtoA, itens.get(0).produtoId());
        assertEquals(new BigDecimal("15.00"),
                jdbcTemplate.queryForObject("select preco_venda from produtos where id = ?",
                        BigDecimal.class, produtoA));
        assertEquals(0, new BigDecimal("7.50").compareTo(itens.get(0).precoUnitario()));
        assertTrue(repository.buscarDetalhe(contaB, vendaComItem).isEmpty());
        assertTrue(repository.listarItens(contaB, vendaComItem).isEmpty());
    }

    @Test
    void itensDeVariasVendasVemEmUmaConsultaAgrupadosEIsolados() {
        var itens = repository.listarItensDasVendas(contaA, java.util.List.of(vendaComItem, vendaAgregada));

        assertEquals(1, itens.size());
        assertEquals(1, itens.get(vendaComItem).size());
        assertEquals(produtoA, itens.get(vendaComItem).get(0).produtoId());
        assertFalse(itens.containsKey(vendaAgregada));
        assertTrue(repository.listarItensDasVendas(contaB, java.util.List.of(vendaComItem)).isEmpty());
        assertTrue(repository.listarItensDasVendas(contaA, java.util.List.of()).isEmpty());
    }

    @Test
    void resumoTrazFormaDePagamentoInformada() {
        var filtro = new ConsultaVendasFiltro(LocalDate.of(2026, 11, 20), LocalDate.of(2026, 11, 20),
                null, null, null, null, 0, 20);
        assertEquals("PIX", repository.consultar(contaA, filtro).registros().get(0).formaPagamentoInformada());
    }

    @Test
    void resumoAgregadoExisteMasNaoPodeSerEncontradoPorProduto() {
        var semProduto = new ConsultaVendasFiltro(
                LocalDate.of(2026, 11, 21), LocalDate.of(2026, 11, 21),
                null, null, null, null, 0, 20);
        var resumo = repository.consultar(contaA, semProduto);

        assertEquals(1, resumo.registros().size());
        assertFalse(resumo.registros().get(0).detalhada());

        var comProduto = new ConsultaVendasFiltro(
                LocalDate.of(2026, 11, 21), LocalDate.of(2026, 11, 21),
                null, null, produtoA, null, 0, 20);
        assertEquals(0, repository.consultar(contaA, comProduto).totalRegistros());
    }

    @Test
    void desempataOcorrenciasIguaisPorIdEntrePaginas() {
        LocalDate data = LocalDate.of(2040, 1, 2);
        UUID idMenor = UUID.fromString("00000000-0000-0000-0000-000000000010");
        UUID idMaior = UUID.fromString("00000000-0000-0000-0000-000000000020");
        inserirVenda(idMenor, contaA, usuarioA, data, LocalTime.NOON,
                "VALIDA", "ATENDIMENTO", new BigDecimal("1.00"), null);
        inserirVenda(idMaior, contaA, usuarioA, data, LocalTime.NOON,
                "VALIDA", "ATENDIMENTO", new BigDecimal("2.00"), null);

        var pagina0 = repository.consultar(contaA,
                new ConsultaVendasFiltro(data, data, null, null, null, null, 0, 1));
        var pagina1 = repository.consultar(contaA,
                new ConsultaVendasFiltro(data, data, null, null, null, null, 1, 1));

        assertEquals(2, pagina0.totalRegistros());
        assertEquals(2, pagina0.totalPaginas());
        assertEquals(idMaior, pagina0.registros().get(0).id());
        assertEquals(idMenor, pagina1.registros().get(0).id());
    }

    private void inserirConta(UUID id, String nome) {
        jdbcTemplate.update("insert into contas (id, nome) values (?, ?)", id, nome);
    }

    private void inserirUsuario(UUID id) {
        jdbcTemplate.update("""
                insert into usuarios (id, nome, email, senha_hash)
                values (?, ?, ?, ?)
                """, id, "Usuário de teste", id + "@example.invalid", "hash-de-teste");
    }

    private void inserirProduto(UUID id, UUID contaId, UUID autorId, BigDecimal preco) {
        jdbcTemplate.update("""
                insert into produtos (id, conta_id, nome, preco_venda, criado_por_id)
                values (?, ?, ?, ?, ?)
                """, id, contaId, "Produto de teste", preco, autorId);
    }

    private void inserirVenda(UUID id, UUID contaId, UUID autorId, LocalDate data,
                              LocalTime hora, String situacao, String origem,
                              BigDecimal total, String formaPagamento) {
        jdbcTemplate.update("""
                insert into vendas
                    (id, conta_id, autor_id, ocorrencia_data, ocorrencia_hora, ocorrencia_fuso,
                     situacao, origem, total_registrado, forma_pagamento_informada)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, contaId, autorId, data, hora, "America/Sao_Paulo",
                situacao, origem, total, formaPagamento);
    }

    private void inserirItem(UUID vendaId, UUID produtoId, BigDecimal precoSnapshot) {
        jdbcTemplate.update("""
                insert into itens_venda
                    (id, venda_id, produto_id, nome_snapshot, quantidade,
                     preco_unitario_snapshot, custo_unitario_snapshot)
                values (?, ?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID(), vendaId, produtoId, "Nome histórico",
                new BigDecimal("2.000"), precoSnapshot, new BigDecimal("3.00"));
    }
}
