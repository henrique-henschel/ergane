package br.app.ergane.api.operacao.model;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.util.UUID;

/** Parte do agregado Venda: retrato do item no momento da venda (RT02). */
@Entity
@Table(name = "itens_venda")
public class ItemVenda {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID produtoId;

    @Column(nullable = false, updatable = false, length = 100)
    private String nomeSnapshot;

    @Column(nullable = true, updatable = false, length = 100)
    private String diferenciadorSnapshot;

    /** D02 pendente: fracionamento. */
    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal quantidade;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal precoUnitarioSnapshot;

    @Column(nullable = true, updatable = false, precision = 12, scale = 2)
    private BigDecimal custoUnitarioSnapshot;

    protected ItemVenda() {

    }

    public ItemVenda(UUID produtoId, String nomeSnapshot, String diferenciadorSnapshot, BigDecimal quantidade,
                     BigDecimal precoUnitarioSnapshot, BigDecimal custoUnitarioSnapshot) {
        this.produtoId = produtoId;
        this.nomeSnapshot = nomeSnapshot;
        this.diferenciadorSnapshot = diferenciadorSnapshot;
        this.quantidade = quantidade;
        this.precoUnitarioSnapshot = precoUnitarioSnapshot;
        this.custoUnitarioSnapshot = custoUnitarioSnapshot;
    }

    public UUID getId() {
        return id;
    }

    public UUID getProdutoId() {
        return produtoId;
    }

    public String getNomeSnapshot() {
        return nomeSnapshot;
    }

    public String getDiferenciadorSnapshot() {
        return diferenciadorSnapshot;
    }

    public BigDecimal getQuantidade() {
        return quantidade;
    }

    public BigDecimal getPrecoUnitarioSnapshot() {
        return precoUnitarioSnapshot;
    }

    public BigDecimal getCustoUnitarioSnapshot() {
        return custoUnitarioSnapshot;
    }

}
