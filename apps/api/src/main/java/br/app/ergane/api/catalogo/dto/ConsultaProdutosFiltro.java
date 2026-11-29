package br.app.ergane.api.catalogo.dto;

import br.app.ergane.api.catalogo.model.SituacaoQuantidade;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/** UC04: filtros combináveis da listagem de produtos; todos opcionais. */
public record ConsultaProdutosFiltro(
    @Size(max = 100, message = "Erro! A busca deve ter no máximo 100 caracteres.")
    String nome,
    UUID categoriaId,
    Boolean semCategoria,
    @Pattern(regexp = "^(SEM_ACOMPANHAMENTO|SALDO_DESCONHECIDO|SEM_SALDO|COM_SALDO)$",
            message = "Erro! Situação de quantidade inválida.")
    String situacaoQuantidade,
    @Pattern(regexp = "^(az|za)$", message = "Erro! Ordem inválida. Use az ou za.")
    String ordem,
    @Min(value = 0, message = "Erro! A página deve ser 0 ou maior.")
    Integer pagina,
    @Min(value = 1, message = "Erro! O tamanho da página deve ser de 1 a 100.")
    @Max(value = 100, message = "Erro! O tamanho da página deve ser de 1 a 100.")
    Integer tamanho
) {

    public ConsultaProdutosFiltro {
        nome = textoOpcional(nome);
        situacaoQuantidade = textoOpcional(situacaoQuantidade);
        ordem = textoOpcional(ordem);
    }

    @AssertTrue(message = "Erro! Escolha uma categoria ou Sem categoria, não os dois.")
    public boolean isCategoriaValida() {
        return categoriaId == null || !somenteSemCategoria();
    }

    public boolean somenteSemCategoria() {
        return Boolean.TRUE.equals(semCategoria);
    }

    public SituacaoQuantidade situacaoEfetiva() {
        return situacaoQuantidade == null ? null : SituacaoQuantidade.valueOf(situacaoQuantidade);
    }

    public boolean decrescente() {
        return "za".equals(ordem);
    }

    public int paginaEfetiva() {
        return pagina == null ? 0 : pagina;
    }

    public int tamanhoEfetivo() {
        return tamanho == null ? 20 : tamanho;
    }

    private static String textoOpcional(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }

}
