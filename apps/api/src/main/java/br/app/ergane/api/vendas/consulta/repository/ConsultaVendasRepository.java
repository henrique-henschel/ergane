package br.app.ergane.api.vendas.consulta.repository;

import br.app.ergane.api.operacao.model.LocalizacaoVenda;
import java.time.OffsetDateTime;

import br.app.ergane.api.vendas.consulta.dto.ConsultaVendasFiltro;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * faz as consultas sql de vendas e limita os resultados à conta autorizada informada
 * pelo servico.
 */
@Repository
public class ConsultaVendasRepository {

    private static final RowMapper<VendaResumoLinha> RESUMO_MAPPER = (rs, row) ->
            new VendaResumoLinha(uuid(rs, "id"), rs.getObject("ocorrencia_data", LocalDate.class),
                    rs.getObject("ocorrencia_hora", LocalTime.class), rs.getString("ocorrencia_fuso"),
                    rs.getBigDecimal("total_registrado"), rs.getString("origem"),
                    rs.getString("situacao"), rs.getBoolean("detalhada"),
                    rs.getString("forma_pagamento_informada"));

    private final JdbcTemplate jdbcTemplate;

    public ConsultaVendasRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public BigDecimal somar(UUID contaId, ConsultaVendasFiltro filtro) {
        FiltroSql where = montarFiltro(contaId, filtro);
        return jdbcTemplate.queryForObject(
                "select coalesce(sum(v.total_registrado), 0.00) from vendas v " + where.sql(),
                BigDecimal.class,
                where.parametros().toArray());
    }

    public PaginaConsulta consultar(UUID contaId, ConsultaVendasFiltro filtro) {
        FiltroSql where = montarFiltro(contaId, filtro);
        String fromAndWhere = " from vendas v " + where.sql();
        long total = jdbcTemplate.queryForObject(
                "select count(*)" + fromAndWhere,
                Long.class,
                where.parametros().toArray());

        int pagina = filtro.paginaEfetiva();
        int tamanho = filtro.tamanhoEfetivo();
        long offset = (long) pagina * tamanho;
        List<Object> parametros = new ArrayList<>(where.parametros());
        parametros.add(tamanho);
        parametros.add(offset);

        String sql = """
                select v.id, v.ocorrencia_data, v.ocorrencia_hora, v.ocorrencia_fuso,
                       v.total_registrado, v.origem, v.situacao, v.forma_pagamento_informada,
                       exists (select 1 from itens_venda i join produtos p on p.id = i.produto_id and p.conta_id = v.conta_id where i.venda_id = v.id) as detalhada
                """ + fromAndWhere + """
                 order by v.ocorrencia_data desc, v.ocorrencia_hora desc nulls last, v.id desc
                 limit ? offset ?
                """;

        List<VendaResumoLinha> registros = jdbcTemplate.query(sql, RESUMO_MAPPER, parametros.toArray());
        int totalPaginas = total == 0 ? 0 : (int) ((total + tamanho - 1) / tamanho);
        return new PaginaConsulta(registros, total, pagina, tamanho, totalPaginas);
    }

    public Optional<VendaDetalheLinha> buscarDetalhe(UUID contaId, UUID vendaId) {
        List<VendaDetalheLinha> resultados = jdbcTemplate.query("""
                select v.id, v.ocorrencia_data, v.ocorrencia_hora, v.ocorrencia_fuso,
                       v.total_registrado, v.origem, v.situacao, v.forma_pagamento_informada,
                       v.encomenda_origem_id, v.localizacao_latitude, v.localizacao_longitude,
                       v.localizacao_precisao_metros, v.localizacao_capturada_em,
                       coalesce(saldo.total_recebido, 0) as total_recebido,
                       greatest(coalesce(saldo.total_devido, v.total_registrado)
                           - coalesce(saldo.total_recebido, 0), 0) as saldo_em_aberto
                from vendas v
                left join lateral (
                    select sum(o.valor_devido_vigente) as total_devido,
                           sum((select coalesce(sum(r.valor), 0)
                                from recebimentos_informados r
                                where r.conta_id = o.conta_id and r.obrigacao_id = o.id)) as total_recebido
                    from obrigacoes_financeiras o
                    where o.conta_id = v.conta_id
                      and (o.venda_id = v.id or
                           (v.encomenda_origem_id is not null and o.encomenda_id = v.encomenda_origem_id))
                ) saldo on true
                where v.conta_id = ? and v.id = ?
                """, (rs, row) -> new VendaDetalheLinha(
                uuid(rs, "id"),
                rs.getObject("ocorrencia_data", LocalDate.class),
                rs.getObject("ocorrencia_hora", LocalTime.class),
                rs.getString("ocorrencia_fuso"),
                rs.getBigDecimal("total_registrado"),
                rs.getString("origem"),
                rs.getString("situacao"),
                rs.getString("forma_pagamento_informada"),
                uuid(rs, "encomenda_origem_id"),
                rs.getBigDecimal("total_recebido"),
                rs.getBigDecimal("saldo_em_aberto"),
                rs.getBigDecimal("localizacao_latitude") == null ? null : new LocalizacaoVenda(
                        rs.getBigDecimal("localizacao_latitude"), rs.getBigDecimal("localizacao_longitude"),
                        rs.getBigDecimal("localizacao_precisao_metros"),
                        rs.getObject("localizacao_capturada_em", OffsetDateTime.class).toInstant())
        ), contaId, vendaId);
        return resultados.stream().findFirst();
    }

    public List<ItemLinha> listarItens(UUID contaId, UUID vendaId) {
        return jdbcTemplate.query("""
                select i.id, i.produto_id, i.nome_snapshot, i.diferenciador_snapshot,
                       i.quantidade, i.preco_unitario_snapshot, i.custo_unitario_snapshot
                from itens_venda i
                join vendas v on v.id = i.venda_id
                join produtos p on p.id = i.produto_id and p.conta_id = v.conta_id
                where v.conta_id = ? and v.id = ?
                order by i.id asc
                """, (rs, row) -> new ItemLinha(
                uuid(rs, "id"), uuid(rs, "produto_id"), rs.getString("nome_snapshot"),
                rs.getString("diferenciador_snapshot"), rs.getBigDecimal("quantidade"),
                rs.getBigDecimal("preco_unitario_snapshot"), rs.getBigDecimal("custo_unitario_snapshot")
        ), contaId, vendaId);
    }

    /** busca os itens de varias vendas da conta em uma unica consulta, agrupados por venda. */
    public Map<UUID, List<ItemLinha>> listarItensDasVendas(UUID contaId, List<UUID> vendaIds) {
        if (vendaIds.isEmpty()) {
            return Map.of();
        }
        String marcadores = String.join(", ", Collections.nCopies(vendaIds.size(), "?"));
        List<Object> parametros = new ArrayList<>();
        parametros.add(contaId);
        parametros.addAll(vendaIds);
        Map<UUID, List<ItemLinha>> itens = new HashMap<>();
        RowCallbackHandler agrupar = rs -> itens.computeIfAbsent(uuid(rs, "venda_id"), id -> new ArrayList<>())
                .add(new ItemLinha(uuid(rs, "id"), uuid(rs, "produto_id"), rs.getString("nome_snapshot"),
                        rs.getString("diferenciador_snapshot"), rs.getBigDecimal("quantidade"),
                        rs.getBigDecimal("preco_unitario_snapshot"), rs.getBigDecimal("custo_unitario_snapshot")));
        jdbcTemplate.query("""
                select i.venda_id, i.id, i.produto_id, i.nome_snapshot, i.diferenciador_snapshot,
                       i.quantidade, i.preco_unitario_snapshot, i.custo_unitario_snapshot
                from itens_venda i
                join vendas v on v.id = i.venda_id
                join produtos p on p.id = i.produto_id and p.conta_id = v.conta_id
                where v.conta_id = ? and v.id in (%s)
                order by i.venda_id, i.id asc
                """.formatted(marcadores), agrupar, parametros.toArray());
        return itens;
    }

    private FiltroSql montarFiltro(UUID contaId, ConsultaVendasFiltro filtro) {
        StringBuilder sql = new StringBuilder("where v.conta_id = ?");
        List<Object> parametros = new ArrayList<>();
        parametros.add(contaId);
        adicionar(sql, parametros, "v.ocorrencia_data >= ?", filtro.de());
        adicionar(sql, parametros, "v.ocorrencia_data <= ?", filtro.ate());
        adicionar(sql, parametros, "v.origem = ?", filtro.origemEfetiva());
        adicionar(sql, parametros, "v.situacao = ?", filtro.situacaoEfetiva());
        adicionar(sql, parametros, "v.forma_pagamento_informada = ?", filtro.formaPagamentoEfetiva());
        if (filtro.produtoId() != null) {
            sql.append(" and exists (select 1 from itens_venda i join produtos p on p.id = i.produto_id and p.conta_id = v.conta_id where i.venda_id = v.id and i.produto_id = ?)");
            parametros.add(filtro.produtoId());
        }
        return new FiltroSql(sql.toString(), parametros);
    }

    private static void adicionar(StringBuilder sql, List<Object> parametros, String condicao, Object valor) {
        if (valor != null) {
            sql.append(" and ").append(condicao);
            parametros.add(valor);
        }
    }

    private static UUID uuid(ResultSet rs, String coluna) throws SQLException {
        return rs.getObject(coluna, UUID.class);
    }


    /** guarda as condicoes e os valores usados na consulta sql. */
    private record FiltroSql(String sql, List<Object> parametros) { }

    /** guarda os resultados da consulta paginada antes de criar a resposta. */
    public record PaginaConsulta(List<VendaResumoLinha> registros, long totalRegistros,
                                 int pagina, int tamanho, int totalPaginas) { }

    /** guarda os dados da venda usados no resumo da lista. */
    public record VendaResumoLinha(UUID id, LocalDate dataOcorrencia, LocalTime horaOcorrencia,
                                   String fusoOcorrencia, BigDecimal valor, String origem,
                                   String situacao, boolean detalhada,
                                   String formaPagamentoInformada) { }

    /** guarda os dados da venda usados na resposta de detalhe. */
    public record VendaDetalheLinha(UUID id, LocalDate dataOcorrencia, LocalTime horaOcorrencia,
                                    String fusoOcorrencia,
                                    BigDecimal totalRegistrado, String origem, String situacao,
                                    String formaPagamentoInformada, UUID encomendaOrigemId,
                                    BigDecimal totalRecebido, BigDecimal saldoEmAberto, LocalizacaoVenda localizacao) { }

    /** guarda os dados salvos do item usados na resposta de detalhe. */
    public record ItemLinha(UUID id, UUID produtoId, String nome, String diferenciador,
                            BigDecimal quantidade, BigDecimal precoUnitario, BigDecimal custoUnitario) { }
}
