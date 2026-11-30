package br.app.ergane.api.declaracoesfinanceiras.repository;

import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.model.FormaPagamento;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class RecebimentoInformadoRepository {

    private final JdbcTemplate jdbcTemplate;

    public RecebimentoInformadoRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Resultado registrar(UUID contaId, UUID vendaId, UUID autorId,
                                BigDecimal valor, FormaPagamento forma, LocalDate dataOcorrencia) {
        VendaFinanceira venda = buscarVenda(contaId, vendaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Venda não encontrada."));
        if (!"VALIDA".equals(venda.situacao())) {
            throw new RegraNegocioException("Não é possível informar recebimento de uma venda cancelada.");
        }

        criarObrigacaoSeAusente(contaId, venda);
        Obrigacao obrigacao = bloquearObrigacao(contaId, venda)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Obrigação financeira não encontrada."));

        BigDecimal recebidoAntes = totalRecebido(contaId, obrigacao.id());
        BigDecimal saldoAntes = obrigacao.valorDevido().subtract(recebidoAntes).max(BigDecimal.ZERO);
        if (saldoAntes.signum() <= 0) {
            throw new RegraNegocioException("Esta venda não possui saldo em aberto.");
        }
        if (valor.compareTo(saldoAntes) > 0) {
            throw new RegraNegocioException("O valor recebido não pode ser maior que o saldo em aberto.");
        }

        UUID recebimentoId = jdbcTemplate.queryForObject("""
                insert into recebimentos_informados
                    (conta_id, obrigacao_id, autor_id, valor, forma_informada, ocorrencia_data)
                values (?, ?, ?, ?, ?, ?)
                returning id
                """, UUID.class, contaId, obrigacao.id(), autorId, valor,
                forma == null ? null : forma.name(), dataOcorrencia);

        BigDecimal totalRecebido = recebidoAntes.add(valor);
        BigDecimal saldoEmAberto = obrigacao.valorDevido().subtract(totalRecebido).max(BigDecimal.ZERO);
        return new Resultado(recebimentoId, totalRecebido, saldoEmAberto);
    }

    private Optional<VendaFinanceira> buscarVenda(UUID contaId, UUID vendaId) {
        List<VendaFinanceira> vendas = jdbcTemplate.query("""
                select id, encomenda_origem_id, total_registrado, situacao
                from vendas
                where conta_id = ? and id = ?
                """, (rs, row) -> new VendaFinanceira(
                uuid(rs, "id"), uuid(rs, "encomenda_origem_id"),
                rs.getBigDecimal("total_registrado"), rs.getString("situacao")
        ), contaId, vendaId);
        return vendas.stream().findFirst();
    }

    private void criarObrigacaoSeAusente(UUID contaId, VendaFinanceira venda) {
        jdbcTemplate.update("""
                insert into obrigacoes_financeiras
                    (conta_id, encomenda_id, venda_id, valor_devido_vigente)
                values (?, ?, ?, ?)
                on conflict do nothing
                """, contaId, venda.encomendaId(), venda.id(), venda.totalRegistrado());
    }

    private Optional<Obrigacao> bloquearObrigacao(UUID contaId, VendaFinanceira venda) {
        String vinculo = venda.encomendaId() == null
                ? "o.venda_id = ?"
                : "(o.venda_id = ? or o.encomenda_id = ?)";
        String sql = """
                select o.id, o.valor_devido_vigente
                from obrigacoes_financeiras o
                where o.conta_id = ? and %s
                order by case when o.venda_id = ? then 0 else 1 end
                limit 1
                for update
                """.formatted(vinculo);
        List<Object> parametros = venda.encomendaId() == null
                ? List.of(contaId, venda.id(), venda.id())
                : List.of(contaId, venda.id(), venda.encomendaId(), venda.id());
        List<Obrigacao> obrigacoes = jdbcTemplate.query(sql, (rs, row) -> new Obrigacao(
                uuid(rs, "id"), rs.getBigDecimal("valor_devido_vigente")
        ), parametros.toArray());
        return obrigacoes.stream().findFirst();
    }

    private BigDecimal totalRecebido(UUID contaId, UUID obrigacaoId) {
        return jdbcTemplate.queryForObject("""
                select coalesce(sum(valor), 0)
                from recebimentos_informados
                where conta_id = ? and obrigacao_id = ?
                """, BigDecimal.class, contaId, obrigacaoId);
    }

    private static UUID uuid(ResultSet rs, String coluna) throws SQLException {
        return rs.getObject(coluna, UUID.class);
    }

    public record Resultado(UUID recebimentoId, BigDecimal totalRecebido, BigDecimal saldoEmAberto) { }
    private record VendaFinanceira(UUID id, UUID encomendaId, BigDecimal totalRegistrado, String situacao) { }
    private record Obrigacao(UUID id, BigDecimal valorDevido) { }
}
