package br.app.ergane.api.catalogo.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "movimentacoes_estoque")
public class MovimentoEstoque {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(nullable = false, updatable = false) private UUID contaId;
    @Column(nullable = false, updatable = false) private UUID produtoId;
    @Column(nullable = false, updatable = false) private UUID autorId;
    @Column(nullable = false, updatable = false, length = 100) private String chaveOperacao;
    @Column(nullable = false, updatable = false, precision = 12, scale = 3) private BigDecimal delta;
    @Column(nullable = false, updatable = false, precision = 12, scale = 3) private BigDecimal saldoAnterior;
    @Column(nullable = false, updatable = false, precision = 12, scale = 3) private BigDecimal saldoPosterior;

    protected MovimentoEstoque() { }

    public MovimentoEstoque(UUID contaId, UUID produtoId, UUID autorId, String chaveOperacao,
                            BigDecimal delta, BigDecimal saldoAnterior, BigDecimal saldoPosterior) {
        this.contaId = contaId; this.produtoId = produtoId; this.autorId = autorId;
        this.chaveOperacao = chaveOperacao; this.delta = delta;
        this.saldoAnterior = saldoAnterior; this.saldoPosterior = saldoPosterior;
    }
}
