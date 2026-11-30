package br.app.ergane.api.operacao.model;

import br.app.ergane.api.compartilhado.model.FormaPagamento;
import br.app.ergane.api.compartilhado.model.Ocorrencia;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "vendas")
public class Venda {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = false, updatable = false)
    private UUID autorId;

    @Embedded
    private Ocorrencia ocorrencia;

    @Embedded
    private LocalizacaoVenda localizacao;

    /** D11 pendente: instante de registro de vendas feitas offline. */
    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant registradaEm;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SituacaoVenda situacao;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrigemVenda origem;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalRegistrado;

    @Enumerated(EnumType.STRING)
    @Column(nullable = true, length = 20)
    private FormaPagamento formaPagamentoInformada;

    @Column(nullable = true)
    private UUID encomendaOrigemId;

    @Version
    @Column(nullable = false)
    private Long versao;

    @OneToMany(cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @JoinColumn(name = "venda_id", nullable = false, updatable = false)
    private List<ItemVenda> itens = new ArrayList<>();

    protected Venda() {

    }

    public Venda(UUID contaId, UUID autorId, Ocorrencia ocorrencia, SituacaoVenda situacao, OrigemVenda origem,
                 BigDecimal totalRegistrado, FormaPagamento formaPagamentoInformada, UUID encomendaOrigemId,
                 List<ItemVenda> itens) {
        this(contaId, autorId, ocorrencia, situacao, origem, totalRegistrado, formaPagamentoInformada,
                encomendaOrigemId, itens, null);
    }

    public Venda(UUID contaId, UUID autorId, Ocorrencia ocorrencia, SituacaoVenda situacao, OrigemVenda origem,
                 BigDecimal totalRegistrado, FormaPagamento formaPagamentoInformada, UUID encomendaOrigemId,
                 List<ItemVenda> itens, LocalizacaoVenda localizacao) {
        this.contaId = contaId;
        this.autorId = autorId;
        this.ocorrencia = ocorrencia;
        this.localizacao = localizacao;
        this.situacao = situacao;
        this.origem = origem;
        this.totalRegistrado = totalRegistrado;
        this.formaPagamentoInformada = formaPagamentoInformada;
        this.encomendaOrigemId = encomendaOrigemId;
        if (itens != null) {
            this.itens.addAll(itens);
        }
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public UUID getAutorId() {
        return autorId;
    }

    public Ocorrencia getOcorrencia() {
        return ocorrencia;
    }

    public Instant getRegistradaEm() {
        return registradaEm;
    }

    public SituacaoVenda getSituacao() {
        return situacao;
    }

    public OrigemVenda getOrigem() {
        return origem;
    }

    public BigDecimal getTotalRegistrado() {
        return totalRegistrado;
    }

    public FormaPagamento getFormaPagamentoInformada() {
        return formaPagamentoInformada;
    }

    public UUID getEncomendaOrigemId() {
        return encomendaOrigemId;
    }

    public Long getVersao() {
        return versao;
    }

    public List<ItemVenda> getItens() {
        return Collections.unmodifiableList(itens);
    }

}
