package br.app.ergane.api.operacao.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;

/** UC15: filtros combináveis para consulta de encomendas e entregas pendentes. */
public record ConsultaEncomendasFiltro(
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate de,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate ate,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate entregaPrevista,
        @Pattern(regexp = "^(ABERTA|EM_PREPARACAO|PRONTA|ENTREGUE|CANCELADA)$",
                message = "Erro! Situação de encomenda inválida.")
        String situacao,
        Boolean naoEntregues,
        @Size(max = 100, message = "Erro! A referência de busca deve ter no máximo 100 caracteres.")
        String referencia,
        @Min(value = 0, message = "Erro! A página deve ser 0 ou maior.")
        Integer pagina,
        @Min(value = 1, message = "Erro! O tamanho da página deve ser de 1 a 100.")
        @Max(value = 100, message = "Erro! O tamanho da página deve ser de 1 a 100.")
        Integer tamanho
) {
    public ConsultaEncomendasFiltro {
        situacao = normalizarOpcional(situacao);
        referencia = normalizarOpcional(referencia);
    }

    @AssertTrue(message = "Erro! A data inicial deve ser anterior ou igual à data final.")
    public boolean isPeriodoValido() {
        return de == null || ate == null || !de.isAfter(ate);
    }

    @AssertTrue(message = "Erro! O filtro naoEntregues não pode ser combinado com situação ENTREGUE ou CANCELADA.")
    public boolean isSituacaoCompativelComNaoEntregues() {
        if (!somenteNaoEntregues() || situacao == null) {
            return true;
        }
        return !"ENTREGUE".equals(situacao) && !"CANCELADA".equals(situacao);
    }

    public LocalDate deEfetivo() {
        return entregaPrevista != null ? entregaPrevista : de;
    }

    public LocalDate ateEfetivo() {
        return entregaPrevista != null ? entregaPrevista : ate;
    }

    public String situacaoEfetiva() {
        return situacao;
    }

    public boolean somenteNaoEntregues() {
        return Boolean.TRUE.equals(naoEntregues);
    }

    public String referenciaEfetiva() {
        return referencia;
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
