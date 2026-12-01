package br.app.ergane.api.operacao.repository;

import br.app.ergane.api.operacao.dto.ConsultaEncomendasFiltro;
import br.app.ergane.api.operacao.dto.DevolucaoEncomendaResponse;
import br.app.ergane.api.operacao.dto.EncomendaDetalheResponse;
import br.app.ergane.api.operacao.dto.HistoricoSituacaoEncomendaResponse;
import br.app.ergane.api.operacao.dto.ItemEncomendaResponse;
import br.app.ergane.api.operacao.dto.RecebimentoEncomendaResponse;
import br.app.ergane.api.operacao.dto.ResumoFinanceiroEncomendaResponse;
import br.app.ergane.api.operacao.model.SituacaoEncomenda;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * UC15–UC19: consultas SQL de encomendas com separação explícita entre estado operacional e financeiro,
 * garantindo isolamento por conta (RT01) e evitando duplicação de sinais quando há venda vinculada (RT05).
 */
@Repository
public class ConsultaEncomendasRepository {

    private static final RowMapper<EncomendaLinha> ENCOMENDA_MAPPER = (rs, row) -> new EncomendaLinha(
            uuid(rs, "id"),
            uuid(rs, "conta_id"),
            uuid(rs, "autor_id"),
            rs.getString("referencia_pedido"),
            rs.getString("contato_opcional"),
            rs.getString("descricao"),
            rs.getBigDecimal("total_combinado"),
            rs.getObject("entrega_prevista", LocalDate.class),
            rs.getString("situacao"),
            uuid(rs, "venda_gerada_id"),
            rs.getLong("versao"),
            rs.getObject("criada_em", OffsetDateTime.class).toInstant(),
            uuid(rs, "obrigacao_id"),
            rs.getBigDecimal("valor_devido_vigente"),
            rs.getBigDecimal("total_recebido"),
            rs.getBigDecimal("total_devolvido"),
            rs.getBigDecimal("saldo_informado")
    );

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper json;

    public ConsultaEncomendasRepository(JdbcTemplate jdbcTemplate, ObjectMapper json) {
        this.jdbcTemplate = jdbcTemplate;
        this.json = json;
    }

    public PaginaConsulta consultar(UUID contaId, ConsultaEncomendasFiltro filtro) {
        FiltroSql where = montarFiltro(contaId, filtro);
        String fromAndWhere = " from encomendas e " + joinFinanceiroLateral() + " " + where.sql();

        long total = jdbcTemplate.queryForObject(
                "select count(*) from encomendas e " + where.sql(),
                Long.class,
                where.parametros().toArray()
        );

        int pagina = filtro.paginaEfetiva();
        int tamanho = filtro.tamanhoEfetivo();
        long offset = (long) pagina * tamanho;

        List<Object> parametros = new ArrayList<>(where.parametros());
        parametros.add(tamanho);
        parametros.add(offset);

        String sql = selectEncomendaComFinanceiro() + fromAndWhere + """
                 order by e.entrega_prevista asc, e.criada_em desc, e.id asc
                 limit ? offset ?
                """;

        List<EncomendaLinha> linhas = jdbcTemplate.query(sql, ENCOMENDA_MAPPER, parametros.toArray());
        Map<UUID, List<ItemEncomendaResponse>> itensPorEncomenda = listarItensEmLote(
                contaId,
                linhas.stream().map(EncomendaLinha::id).toList()
        );

        List<EncomendaDetalheResponse> registros = linhas.stream()
                .map(linha -> montarDetalhe(
                        linha,
                        itensPorEncomenda.getOrDefault(linha.id(), List.of()),
                        List.of(),
                        List.of(),
                        List.of()
                ))
                .toList();

        int totalPaginas = total == 0 ? 0 : (int) ((total + tamanho - 1) / tamanho);
        return new PaginaConsulta(registros, total, pagina, tamanho, totalPaginas);
    }

    public Optional<EncomendaDetalheResponse> buscarDetalhe(UUID contaId, UUID encomendaId) {
        String sql = selectEncomendaComFinanceiro()
                + " from encomendas e "
                + joinFinanceiroLateral()
                + " where e.conta_id = ? and e.id = ?";
        List<EncomendaLinha> linhas = jdbcTemplate.query(sql, ENCOMENDA_MAPPER, contaId, encomendaId);
        if (linhas.isEmpty()) {
            return Optional.empty();
        }
        EncomendaLinha linha = linhas.getFirst();
        List<ItemEncomendaResponse> itens = listarItens(contaId, encomendaId);
        List<HistoricoSituacaoEncomendaResponse> historico = listarHistorico(contaId, encomendaId);
        List<RecebimentoEncomendaResponse> recebimentos = listarRecebimentos(
                contaId, encomendaId, linha.vendaGeradaId());
        List<DevolucaoEncomendaResponse> devolucoes = listarDevolucoes(
                contaId, encomendaId, linha.vendaGeradaId());

        return Optional.of(montarDetalhe(linha, itens, historico, recebimentos, devolucoes));
    }

    public BigDecimal totalRecebidoLiquido(UUID contaId, UUID encomendaId, UUID vendaGeradaId) {
        return jdbcTemplate.queryForObject("""
                select coalesce((
                    select coalesce(sum(r.valor), 0.00)
                    from recebimentos_informados r
                    join obrigacoes_financeiras o on o.conta_id = r.conta_id and o.id = r.obrigacao_id
                    where o.conta_id = ?
                      and (o.encomenda_id = ? or (cast(? as uuid) is not null and o.venda_id = cast(? as uuid)))
                ), 0.00) - coalesce((
                    select coalesce(sum(d.valor), 0.00)
                    from devolucoes_informadas d
                    join obrigacoes_financeiras o on o.conta_id = d.conta_id and o.id = d.obrigacao_id
                    where o.conta_id = ?
                      and (o.encomenda_id = ? or (cast(? as uuid) is not null and o.venda_id = cast(? as uuid)))
                ), 0.00)
                """, BigDecimal.class,
                contaId, encomendaId, vendaGeradaId, vendaGeradaId,
                contaId, encomendaId, vendaGeradaId, vendaGeradaId);
    }

    public void atualizarOuVincularObrigacaoNaEdicao(UUID contaId, UUID encomendaId, BigDecimal novoTotal) {
        jdbcTemplate.update("""
                update obrigacoes_financeiras
                set valor_devido_vigente = ?, versao = versao + 1
                where conta_id = ? and encomenda_id = ?
                """, novoTotal, contaId, encomendaId);
    }

    public void vincularObrigacaoFinanceiraNaConclusao(UUID contaId, UUID encomendaId, UUID vendaId,
                                                       BigDecimal valorDevido) {
        int atualizadas = jdbcTemplate.update("""
                update obrigacoes_financeiras
                set venda_id = ?, encomenda_id = ?, valor_devido_vigente = ?, versao = versao + 1
                where conta_id = ? and (encomenda_id = ? or venda_id = ?)
                """, vendaId, encomendaId, valorDevido, contaId, encomendaId, vendaId);
        if (atualizadas == 0) {
            jdbcTemplate.update("""
                    insert into obrigacoes_financeiras (conta_id, encomenda_id, venda_id, valor_devido_vigente)
                    values (?, ?, ?, ?)
                    on conflict do nothing
                    """, contaId, encomendaId, vendaId, valorDevido);
        }
    }

    public void removerItensDaEncomenda(UUID encomendaId) {
        jdbcTemplate.update("delete from itens_encomenda where encomenda_id = ?", encomendaId);
    }

    private static String selectEncomendaComFinanceiro() {
        return """
                select e.id, e.conta_id, e.autor_id, e.referencia_pedido, e.contato_opcional,
                       e.descricao, e.total_combinado, e.entrega_prevista, e.situacao,
                       e.venda_gerada_id, e.versao, e.criada_em,
                       fin.obrigacao_id,
                       coalesce(fin.valor_devido_vigente, e.total_combinado) as valor_devido_vigente,
                       coalesce(fin.total_recebido, 0.00) as total_recebido,
                       coalesce(fin.total_devolvido, 0.00) as total_devolvido,
                       greatest(
                           coalesce(fin.valor_devido_vigente, e.total_combinado)
                           - (coalesce(fin.total_recebido, 0.00) - coalesce(fin.total_devolvido, 0.00)),
                           0.00
                       ) as saldo_informado
                """;
    }

    private static String joinFinanceiroLateral() {
        return """
                left join lateral (
                    select (array_agg(o.id order by case when o.encomenda_id = e.id then 0 else 1 end))[1] as obrigacao_id,
                           max(o.valor_devido_vigente) as valor_devido_vigente,
                           coalesce(sum((
                               select coalesce(sum(r.valor), 0.00)
                               from recebimentos_informados r
                               where r.conta_id = o.conta_id and r.obrigacao_id = o.id
                           )), 0.00) as total_recebido,
                           coalesce(sum((
                               select coalesce(sum(d.valor), 0.00)
                               from devolucoes_informadas d
                               where d.conta_id = o.conta_id and d.obrigacao_id = o.id
                           )), 0.00) as total_devolvido
                    from obrigacoes_financeiras o
                    where o.conta_id = e.conta_id
                      and (o.encomenda_id = e.id or (e.venda_gerada_id is not null and o.venda_id = e.venda_gerada_id))
                ) fin on true
                """;
    }

    private FiltroSql montarFiltro(UUID contaId, ConsultaEncomendasFiltro filtro) {
        StringBuilder sql = new StringBuilder("where e.conta_id = ?");
        List<Object> parametros = new ArrayList<>();
        parametros.add(contaId);

        adicionar(sql, parametros, "e.entrega_prevista >= ?", filtro.deEfetivo());
        adicionar(sql, parametros, "e.entrega_prevista <= ?", filtro.ateEfetivo());
        adicionar(sql, parametros, "e.situacao = ?", filtro.situacaoEfetiva());

        if (filtro.somenteNaoEntregues()) {
            sql.append(" and e.situacao in ('ABERTA', 'EM_PREPARACAO', 'PRONTA')");
        }

        if (filtro.referenciaEfetiva() != null) {
            String termo = "%" + escaparLike(filtro.referenciaEfetiva().toLowerCase()) + "%";
            sql.append(" and (lower(e.referencia_pedido) like ? escape '\\' or lower(coalesce(e.descricao, '')) like ? escape '\\')");
            parametros.add(termo);
            parametros.add(termo);
        }

        return new FiltroSql(sql.toString(), parametros);
    }

    private List<ItemEncomendaResponse> listarItens(UUID contaId, UUID encomendaId) {
        return jdbcTemplate.query("""
                select i.id, i.produto_id, i.descricao_snapshot, i.quantidade, i.preco_unitario
                from itens_encomenda i
                join encomendas e on e.id = i.encomenda_id
                where e.conta_id = ? and e.id = ?
                order by i.id asc
                """, (rs, row) -> new ItemEncomendaResponse(
                uuid(rs, "id"),
                uuid(rs, "produto_id"),
                rs.getString("descricao_snapshot"),
                rs.getBigDecimal("quantidade"),
                rs.getBigDecimal("preco_unitario")
        ), contaId, encomendaId);
    }

    private Map<UUID, List<ItemEncomendaResponse>> listarItensEmLote(UUID contaId, List<UUID> encomendaIds) {
        if (encomendaIds.isEmpty()) {
            return Map.of();
        }
        String placeholders = String.join(",", Collections.nCopies(encomendaIds.size(), "?"));
        List<Object> params = new ArrayList<>();
        params.add(contaId);
        params.addAll(encomendaIds);

        Map<UUID, List<ItemEncomendaResponse>> resultado = new HashMap<>();
        jdbcTemplate.query("""
                select i.encomenda_id, i.id, i.produto_id, i.descricao_snapshot, i.quantidade, i.preco_unitario
                from itens_encomenda i
                join encomendas e on e.id = i.encomenda_id
                where e.conta_id = ? and i.encomenda_id in (%s)
                order by i.id asc
                """.formatted(placeholders), rs -> {
            UUID encId = uuid(rs, "encomenda_id");
            ItemEncomendaResponse item = new ItemEncomendaResponse(
                    uuid(rs, "id"),
                    uuid(rs, "produto_id"),
                    rs.getString("descricao_snapshot"),
                    rs.getBigDecimal("quantidade"),
                    rs.getBigDecimal("preco_unitario")
            );
            resultado.computeIfAbsent(encId, k -> new ArrayList<>()).add(item);
        }, params.toArray());
        return resultado;
    }

    private List<HistoricoSituacaoEncomendaResponse> listarHistorico(UUID contaId, UUID encomendaId) {
        return jdbcTemplate.query("""
                select a.id, a.versao_anterior, a.versao_nova, a.valores_anteriores, a.valores_posteriores,
                       a.autor_id, a.ocorrida_em, a.motivo
                from alteracoes_auditadas a
                where a.conta_id = ? and a.entidade_tipo = 'ENCOMENDA' and a.entidade_id = ?
                order by a.versao_nova asc, a.ocorrida_em asc
                """, (rs, row) -> new HistoricoSituacaoEncomendaResponse(
                uuid(rs, "id"),
                rs.getObject("versao_anterior", Long.class),
                rs.getLong("versao_nova"),
                extrairSituacao(rs.getString("valores_anteriores")),
                extrairSituacao(rs.getString("valores_posteriores")),
                uuid(rs, "autor_id"),
                rs.getObject("ocorrida_em", OffsetDateTime.class).toInstant(),
                rs.getString("motivo")
        ), contaId, encomendaId);
    }

    private List<RecebimentoEncomendaResponse> listarRecebimentos(UUID contaId, UUID encomendaId, UUID vendaGeradaId) {
        return jdbcTemplate.query("""
                select distinct r.id, r.autor_id, r.valor, r.forma_informada,
                       r.ocorrencia_data, r.ocorrencia_hora, r.ocorrencia_fuso, r.registrado_em
                from recebimentos_informados r
                join obrigacoes_financeiras o on o.conta_id = r.conta_id and o.id = r.obrigacao_id
                where o.conta_id = ?
                  and (o.encomenda_id = ? or (cast(? as uuid) is not null and o.venda_id = cast(? as uuid)))
                order by r.ocorrencia_data asc, r.registrado_em asc, r.id asc
                """, (rs, row) -> new RecebimentoEncomendaResponse(
                uuid(rs, "id"),
                uuid(rs, "autor_id"),
                rs.getBigDecimal("valor"),
                rs.getString("forma_informada"),
                rs.getObject("ocorrencia_data", LocalDate.class),
                rs.getObject("ocorrencia_hora", LocalTime.class),
                rs.getString("ocorrencia_fuso"),
                rs.getObject("registrado_em", OffsetDateTime.class).toInstant()
        ), contaId, encomendaId, vendaGeradaId, vendaGeradaId);
    }

    private List<DevolucaoEncomendaResponse> listarDevolucoes(UUID contaId, UUID encomendaId, UUID vendaGeradaId) {
        return jdbcTemplate.query("""
                select distinct d.id, d.recebimento_origem_id, d.autor_id, d.valor, d.motivo,
                       d.ocorrencia_data, d.ocorrencia_hora, d.ocorrencia_fuso, d.registrada_em
                from devolucoes_informadas d
                join obrigacoes_financeiras o on o.conta_id = d.conta_id and o.id = d.obrigacao_id
                where o.conta_id = ?
                  and (o.encomenda_id = ? or (cast(? as uuid) is not null and o.venda_id = cast(? as uuid)))
                order by d.ocorrencia_data asc, d.registrada_em asc, d.id asc
                """, (rs, row) -> new DevolucaoEncomendaResponse(
                uuid(rs, "id"),
                uuid(rs, "recebimento_origem_id"),
                uuid(rs, "autor_id"),
                rs.getBigDecimal("valor"),
                rs.getString("motivo"),
                rs.getObject("ocorrencia_data", LocalDate.class),
                rs.getObject("ocorrencia_hora", LocalTime.class),
                rs.getString("ocorrencia_fuso"),
                rs.getObject("registrada_em", OffsetDateTime.class).toInstant()
        ), contaId, encomendaId, vendaGeradaId, vendaGeradaId);
    }

    private String extrairSituacao(String jsonTexto) {
        if (jsonTexto == null || jsonTexto.isBlank()) {
            return null;
        }
        try {
            JsonNode node = json.readTree(jsonTexto);
            JsonNode situacaoNode = node.get("situacao");
            return situacaoNode != null && !situacaoNode.isNull() ? situacaoNode.asText() : null;
        } catch (Exception e) {
            return null;
        }
    }

    private static EncomendaDetalheResponse montarDetalhe(
            EncomendaLinha linha,
            List<ItemEncomendaResponse> itens,
            List<HistoricoSituacaoEncomendaResponse> historico,
            List<RecebimentoEncomendaResponse> recebimentos,
            List<DevolucaoEncomendaResponse> devolucoes) {
        boolean pendenteEntrega = "ABERTA".equals(linha.situacao())
                || "EM_PREPARACAO".equals(linha.situacao())
                || "PRONTA".equals(linha.situacao());

        ResumoFinanceiroEncomendaResponse financeiro = new ResumoFinanceiroEncomendaResponse(
                linha.obrigacaoId(),
                linha.valorDevidoVigente(),
                linha.totalRecebido(),
                linha.totalDevolvido(),
                linha.saldoInformado(),
                recebimentos,
                devolucoes
        );

        return new EncomendaDetalheResponse(
                linha.id(),
                linha.contaId(),
                linha.autorId(),
                linha.referenciaPedido(),
                linha.contatoOpcional(),
                linha.descricao(),
                linha.totalCombinado(),
                linha.entregaPrevista(),
                linha.situacao(),
                pendenteEntrega,
                linha.vendaGeradaId(),
                linha.versao(),
                linha.criadaEm(),
                itens,
                proximasSituacoesDe(linha.situacao()),
                acoesDisponiveisDe(linha.situacao()),
                historico,
                financeiro
        );
    }

    public static List<String> proximasSituacoesDe(String situacao) {
        if (situacao == null) {
            return List.of();
        }
        return switch (SituacaoEncomenda.valueOf(situacao)) {
            case ABERTA -> List.of(SituacaoEncomenda.EM_PREPARACAO.name());
            case EM_PREPARACAO -> List.of(SituacaoEncomenda.PRONTA.name());
            case PRONTA, ENTREGUE, CANCELADA -> List.of();
        };
    }

    public static List<String> acoesDisponiveisDe(String situacao) {
        if (situacao == null) {
            return List.of();
        }
        return switch (SituacaoEncomenda.valueOf(situacao)) {
            case ABERTA, EM_PREPARACAO -> List.of("EDITAR", "ATUALIZAR_SITUACAO", "CONCLUIR", "CANCELAR");
            case PRONTA -> List.of("EDITAR", "CONCLUIR", "CANCELAR");
            case ENTREGUE, CANCELADA -> List.of();
        };
    }

    private static void adicionar(StringBuilder sql, List<Object> parametros, String condicao, Object valor) {
        if (valor != null) {
            sql.append(" and ").append(condicao);
            parametros.add(valor);
        }
    }

    private static String escaparLike(String termo) {
        return termo.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private static UUID uuid(ResultSet rs, String coluna) throws SQLException {
        return rs.getObject(coluna, UUID.class);
    }

    private record FiltroSql(String sql, List<Object> parametros) {
    }

    public record PaginaConsulta(List<EncomendaDetalheResponse> registros, long totalRegistros,
                                 int pagina, int tamanho, int totalPaginas) {
    }

    private record EncomendaLinha(
            UUID id,
            UUID contaId,
            UUID autorId,
            String referenciaPedido,
            String contatoOpcional,
            String descricao,
            BigDecimal totalCombinado,
            LocalDate entregaPrevista,
            String situacao,
            UUID vendaGeradaId,
            Long versao,
            Instant criadaEm,
            UUID obrigacaoId,
            BigDecimal valorDevidoVigente,
            BigDecimal totalRecebido,
            BigDecimal totalDevolvido,
            BigDecimal saldoInformado
    ) {
    }
}
