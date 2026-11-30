package br.app.ergane.api.acompanhamento.model;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** Meta de vendas válidas para um período (UC29). */
@Entity
@Table(name = "metas_vendas")
public class MetaVendas {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = false)
    private LocalDate inicio;

    @Column(nullable = false)
    private LocalDate fim;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valorAlvo;

    @Version
    @Column(nullable = false)
    private Long versao;

    protected MetaVendas() {

    }

    public MetaVendas(UUID contaId, LocalDate inicio, LocalDate fim, BigDecimal valorAlvo) {
        this.contaId = contaId;
        this.inicio = inicio;
        this.fim = fim;
        this.valorAlvo = valorAlvo;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public LocalDate getInicio() {
        return inicio;
    }

    public LocalDate getFim() {
        return fim;
    }

    public BigDecimal getValorAlvo() {
        return valorAlvo;
    }

    public void alterarValorAlvo(BigDecimal valorAlvo) {
        this.valorAlvo = valorAlvo;
    }

    public Long getVersao() {
        return versao;
    }

}
