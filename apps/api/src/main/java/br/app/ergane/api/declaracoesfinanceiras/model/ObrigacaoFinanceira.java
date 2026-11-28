package br.app.ergane.api.declaracoesfinanceiras.model;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Valor devido de uma encomenda e/ou da venda vinculada: a mesma obrigação, sem duplicar
 * venda ou sinal (RT05). O saldo calculado depende da D05 e ainda não é implementado.
 */
@Entity
@Table(name = "obrigacoes_financeiras")
public class ObrigacaoFinanceira {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = true)
    private UUID encomendaId;

    @Column(nullable = true)
    private UUID vendaId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorDevidoVigente;

    @Version
    @Column(nullable = false)
    private Long versao;

    protected ObrigacaoFinanceira() {

    }

    public ObrigacaoFinanceira(UUID contaId, UUID encomendaId, UUID vendaId, BigDecimal valorDevidoVigente) {
        this.contaId = contaId;
        this.encomendaId = encomendaId;
        this.vendaId = vendaId;
        this.valorDevidoVigente = valorDevidoVigente;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public UUID getEncomendaId() {
        return encomendaId;
    }

    public UUID getVendaId() {
        return vendaId;
    }

    public BigDecimal getValorDevidoVigente() {
        return valorDevidoVigente;
    }

    public Long getVersao() {
        return versao;
    }

}
