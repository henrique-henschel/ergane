package br.app.ergane.api.catalogo.model;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "acompanhamentos_quantidade")
public class AcompanhamentoQuantidade {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = false, updatable = false)
    private UUID produtoId;

    @Column(nullable = false)
    private boolean habilitado;

    /** Nulo significa saldo desconhecido, não zero (RT04). D03 pendente. */
    @Column(nullable = true, precision = 12, scale = 3)
    private BigDecimal saldoReferencia;

    @Column(nullable = true)
    private LocalDate dataReferencia;

    @Enumerated(EnumType.STRING)
    @Column(nullable = true, length = 20)
    private PoliticaInsuficiencia politicaInsuficiencia;

    @Column(nullable = true, precision = 12, scale = 3)
    private BigDecimal limiteMinimo;

    @Version
    @Column(nullable = false)
    private Long versao;

    protected AcompanhamentoQuantidade() {

    }

    public AcompanhamentoQuantidade(UUID contaId, UUID produtoId, boolean habilitado, BigDecimal saldoReferencia,
                                    LocalDate dataReferencia, PoliticaInsuficiencia politicaInsuficiencia,
                                    BigDecimal limiteMinimo) {
        this.contaId = contaId;
        this.produtoId = produtoId;
        this.habilitado = habilitado;
        this.saldoReferencia = saldoReferencia;
        this.dataReferencia = dataReferencia;
        this.politicaInsuficiencia = politicaInsuficiencia;
        this.limiteMinimo = limiteMinimo;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public UUID getProdutoId() {
        return produtoId;
    }

    public boolean isHabilitado() {
        return habilitado;
    }

    public BigDecimal getSaldoReferencia() {
        return saldoReferencia;
    }

    public LocalDate getDataReferencia() {
        return dataReferencia;
    }

    public PoliticaInsuficiencia getPoliticaInsuficiencia() {
        return politicaInsuficiencia;
    }

    public BigDecimal getLimiteMinimo() {
        return limiteMinimo;
    }

    public Long getVersao() {
        return versao;
    }

    public void atualizarSaldo(BigDecimal saldoReferencia, LocalDate dataReferencia) {
        this.habilitado = true;
        this.saldoReferencia = saldoReferencia;
        this.dataReferencia = dataReferencia;
    }

    public BigDecimal movimentar(BigDecimal delta, LocalDate dataMovimentacao) {
        if (!this.habilitado || this.saldoReferencia == null) {
            throw new IllegalStateException("O estoque precisa ter acompanhamento e saldo conhecido.");
        }
        BigDecimal anterior = this.saldoReferencia;
        this.saldoReferencia = anterior.add(delta);
        this.dataReferencia = dataMovimentacao;
        return anterior;
    }

    /**
     * Subtrai a quantidade vendida do saldo de referência.
     * Só atualiza se o acompanhamento estiver habilitado e o saldo for conhecido (não nulo).
     */
    public void subtrairDoSaldo(BigDecimal quantidade, LocalDate dataMovimentacao) {
        if (!this.habilitado || this.saldoReferencia == null) {
            return;
        }
        this.saldoReferencia = this.saldoReferencia.subtract(quantidade);
        this.dataReferencia = dataMovimentacao;
    }

}
