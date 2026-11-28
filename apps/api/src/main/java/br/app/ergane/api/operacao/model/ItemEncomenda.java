package br.app.ergane.api.operacao.model;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.util.UUID;

/** Parte do agregado Encomenda: detalhamento opcional, com ou sem produto de catálogo. */
@Entity
@Table(name = "itens_encomenda")
public class ItemEncomenda {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = true)
    private UUID produtoId;

    @Column(nullable = false, length = 200)
    private String descricaoSnapshot;

    /** D02 pendente: fracionamento. */
    @Column(nullable = true, precision = 12, scale = 3)
    private BigDecimal quantidade;

    @Column(nullable = true, precision = 12, scale = 2)
    private BigDecimal precoUnitario;

    protected ItemEncomenda() {

    }

    public ItemEncomenda(UUID produtoId, String descricaoSnapshot, BigDecimal quantidade, BigDecimal precoUnitario) {
        this.produtoId = produtoId;
        this.descricaoSnapshot = descricaoSnapshot;
        this.quantidade = quantidade;
        this.precoUnitario = precoUnitario;
    }

    public UUID getId() {
        return id;
    }

    public UUID getProdutoId() {
        return produtoId;
    }

    public String getDescricaoSnapshot() {
        return descricaoSnapshot;
    }

    public BigDecimal getQuantidade() {
        return quantidade;
    }

    public BigDecimal getPrecoUnitario() {
        return precoUnitario;
    }

}
