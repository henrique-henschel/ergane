package br.app.ergane.api.operacao.model;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "encomendas")
public class Encomenda {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = false, updatable = false)
    private UUID autorId;

    @Column(nullable = false, length = 100)
    private String referenciaPedido;

    @Column(nullable = true, length = 100)
    private String contatoOpcional;

    @Column(nullable = true, length = 500)
    private String descricao;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalCombinado;

    @Column(nullable = false)
    private LocalDate entregaPrevista;

    /** D04 pendente. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SituacaoEncomenda situacao;

    @Column(nullable = true)
    private UUID vendaGeradaId;

    @Version
    @Column(nullable = false)
    private Long versao;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant criadaEm;

    @OneToMany(cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @JoinColumn(name = "encomenda_id", nullable = false, updatable = false)
    private List<ItemEncomenda> itens = new ArrayList<>();

    protected Encomenda() {

    }

    public Encomenda(UUID contaId, UUID autorId, String referenciaPedido, String contatoOpcional, String descricao,
                     BigDecimal totalCombinado, LocalDate entregaPrevista, SituacaoEncomenda situacao,
                     List<ItemEncomenda> itens) {
        this.contaId = contaId;
        this.autorId = autorId;
        this.referenciaPedido = referenciaPedido;
        this.contatoOpcional = contatoOpcional;
        this.descricao = descricao;
        this.totalCombinado = totalCombinado;
        this.entregaPrevista = entregaPrevista;
        this.situacao = situacao;
        if (itens != null) {
            this.itens.addAll(itens);
        }
    }

    /** UC16: atualiza os dados acordados da encomenda enquanto ainda estiver editável. */
    public void editar(String referenciaPedido, String contatoOpcional, String descricao,
                       BigDecimal totalCombinado, LocalDate entregaPrevista, List<ItemEncomenda> novosItens) {
        this.referenciaPedido = referenciaPedido;
        this.contatoOpcional = contatoOpcional;
        this.descricao = descricao;
        this.totalCombinado = totalCombinado;
        this.entregaPrevista = entregaPrevista;
        this.itens.clear();
        if (novosItens != null) {
            this.itens.addAll(novosItens);
        }
    }

    /** UC17: altera o estado operacional do andamento da encomenda. */
    public void alterarSituacao(SituacaoEncomenda novaSituacao) {
        this.situacao = novaSituacao;
    }

    /** UC18: marca a encomenda como entregue e vincula a venda gerada. */
    public void concluir(UUID vendaGeradaId) {
        this.situacao = SituacaoEncomenda.ENTREGUE;
        this.vendaGeradaId = vendaGeradaId;
    }

    /** UC19: cancela a encomenda preservando histórico e sinais. */
    public void cancelar() {
        this.situacao = SituacaoEncomenda.CANCELADA;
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

    public String getReferenciaPedido() {
        return referenciaPedido;
    }

    public String getContatoOpcional() {
        return contatoOpcional;
    }

    public String getDescricao() {
        return descricao;
    }

    public BigDecimal getTotalCombinado() {
        return totalCombinado;
    }

    public LocalDate getEntregaPrevista() {
        return entregaPrevista;
    }

    public SituacaoEncomenda getSituacao() {
        return situacao;
    }

    public UUID getVendaGeradaId() {
        return vendaGeradaId;
    }

    public Long getVersao() {
        return versao;
    }

    public Instant getCriadaEm() {
        return criadaEm;
    }

    public List<ItemEncomenda> getItens() {
        return Collections.unmodifiableList(itens);
    }

}
