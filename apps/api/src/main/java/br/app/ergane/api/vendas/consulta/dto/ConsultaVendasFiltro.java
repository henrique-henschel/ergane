package br.app.ergane.api.vendas.consulta.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Filtros da consulta. O período se refere à ocorrência da venda,
 * não ao instante de sincronização/registro offline ainda definido por D11.
 */
public record ConsultaVendasFiltro(
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate de,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate ate,
        @Pattern(regexp = "^(ATENDIMENTO|OFFLINE|ENCOMENDA|COMPLEMENTO)$")
        String origem,
        @Pattern(regexp = "^(VALIDA|CANCELADA)$")
        String situacao,
        UUID produtoId,
        @Pattern(regexp = "^(DINHEIRO|PIX|CARTAO_DEBITO|CARTAO_CREDITO|OUTRA)$")
        String formaPagamentoInformada,
        @Min(0) Integer pagina,
        @Min(1) @Max(100) Integer tamanho
) {
    public ConsultaVendasFiltro {
        origem = normalizarOpcional(origem);
        situacao = normalizarOpcional(situacao);
        formaPagamentoInformada = normalizarOpcional(formaPagamentoInformada);
    }

    @AssertTrue(message = "A data inicial deve ser anterior ou igual à data final.")
    public boolean isPeriodoValido() {
        return de == null || ate == null || !de.isAfter(ate);
    }

    public String origemEfetiva() {
        return origem;
    }

    public String situacaoEfetiva() {
        return situacao;
    }

    public String formaPagamentoEfetiva() {
        return formaPagamentoInformada;
    }

    public int paginaEfetiva() {
        return pagina == null ? 0 : pagina;
    }

    public int tamanhoEfetivo() {
        return tamanho == null ? 20 : tamanho;
    }

    private static String normalizarOpcional(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
