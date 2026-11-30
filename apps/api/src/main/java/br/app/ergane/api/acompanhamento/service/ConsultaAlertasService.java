package br.app.ergane.api.acompanhamento.service;

import br.app.ergane.api.acompanhamento.dto.AlertaResponse;
import br.app.ergane.api.acompanhamento.model.TipoAviso;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class ConsultaAlertasService {
    private final JdbcTemplate banco;
    private final ContextoConta contexto;
    private final ObjectMapper json;

    public ConsultaAlertasService(JdbcTemplate banco, ContextoConta contexto, ObjectMapper json) {
        this.banco = banco;
        this.contexto = contexto;
        this.json = json;
    }

    @Transactional(readOnly = true)
    public Pagina consultar(UsuarioAutenticado usuario, int pagina) {
        var linhas = banco.query("""
                SELECT a.id, a.tipo, a.referencia_id, a.calculado_em, a.dados_justificativa,
                       q.saldo_referencia, coalesce(q.limite_minimo, m.valor_alvo) AS limite_atual,
                       coalesce(q.data_referencia, m.inicio) AS inicio_atual,
                       coalesce(q.data_referencia, m.fim) AS fim_atual
                FROM eventos_aviso a
                LEFT JOIN acompanhamentos_quantidade q ON a.tipo = 'SALDO_MINIMO'
                    AND q.conta_id = a.conta_id AND q.produto_id = a.referencia_id
                LEFT JOIN metas_vendas m ON a.tipo = 'META_ATINGIDA'
                    AND m.conta_id = a.conta_id AND m.id = a.referencia_id
                WHERE a.conta_id = ?
                  AND NOT EXISTS (
                      SELECT 1 FROM preferencias_notificacao p
                      WHERE p.conta_id = a.conta_id AND p.tipo = a.tipo AND p.canal = 'APLICATIVO'
                        AND (p.usuario_id IS NULL OR p.usuario_id = ?) AND NOT p.habilitada
                  )
                  AND (
                      (q.habilitado AND q.limite_minimo IS NOT NULL
                          AND q.saldo_referencia IS NOT NULL AND q.data_referencia IS NOT NULL)
                      OR m.id IS NOT NULL
                  )
                ORDER BY a.calculado_em DESC, a.id DESC
                LIMIT 51 OFFSET ?
                """, (rs, row) -> interpretar(rs.getObject("id", UUID.class),
                        TipoAviso.valueOf(rs.getString("tipo")), rs.getObject("referencia_id", UUID.class),
                        rs.getObject("calculado_em", OffsetDateTime.class).toInstant(),
                        json.readTree(rs.getString("dados_justificativa")),
                        new BaseAtual(rs.getBigDecimal("saldo_referencia"), rs.getBigDecimal("limite_atual"),
                                rs.getObject("inicio_atual", LocalDate.class), rs.getObject("fim_atual", LocalDate.class))),
                contexto.getContaId(), usuario.usuarioId(), pagina * 50L);
        return new Pagina(linhas.stream().limit(50).filter(Objects::nonNull).toList(), linhas.size() > 50);
    }

    public record Pagina(List<AlertaResponse> registros, boolean temMais) { }

    private record BaseAtual(BigDecimal saldo, BigDecimal limite, LocalDate inicio, LocalDate fim) { }

    private static AlertaResponse interpretar(UUID id, TipoAviso tipo, UUID referencia, Instant avaliado,
                                             JsonNode dados, BaseAtual atual) {
        boolean estoque = tipo == TipoAviso.SALDO_MINIMO;
        var valor = dados.path(estoque ? "saldoConsiderado" : "totalConsiderado");
        var limite = dados.path(estoque ? "limiteMinimo" : "valorAlvo");
        if (!valor.isNumber() || !limite.isNumber() || limite.decimalValue().signum() < 0
                || (estoque && valor.decimalValue().compareTo(limite.decimalValue()) > 0)
                || (!estoque && (limite.decimalValue().signum() == 0
                    || valor.decimalValue().compareTo(limite.decimalValue()) < 0))) return null;
        try {
            LocalDate inicio = LocalDate.parse(dados.path("inicio").asText());
            LocalDate fim = LocalDate.parse(dados.path("fim").asText());
            Instant ocorrido = Instant.parse(dados.path("ocorridoEm").asText());
            if (fim.isBefore(inicio) || ocorrido.isAfter(avaliado)) return null;
            boolean referenciaMudou = limite.decimalValue().compareTo(atual.limite()) != 0
                    || !fim.equals(atual.fim()) || (!estoque && !inicio.equals(atual.inicio()))
                    || (estoque && valor.decimalValue().compareTo(atual.saldo()) != 0);
            var atualidade = dados.path("pendenteSincronizacao").asBoolean(false)
                    ? AlertaResponse.Atualidade.PENDENTE
                    : referenciaMudou ? AlertaResponse.Atualidade.DESATUALIZADO
                        : AlertaResponse.Atualidade.REGISTRO_HISTORICO;
            return new AlertaResponse(id, tipo,
                    estoque ? "Saldo mínimo de estoque" : "Meta de vendas atingida",
                    estoque ? "O saldo de referência chegou ao limite configurado ou ficou abaixo dele."
                            : "O total de vendas considerado alcançou o valor da meta no período.",
                    referencia, ocorrido, avaliado, inicio, fim, valor.decimalValue(), limite.decimalValue(),
                    atualidade);
        } catch (DateTimeParseException erro) {
            return null;
        }
    }
}
