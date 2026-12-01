package br.app.ergane.api.catalogo.model;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "produtos")
public class Produto {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = true)
    private UUID categoriaId;

    @Column(nullable = true, length = 20)
    private String corCard;

    @Column(nullable = false, length = 100)
    private String nome;

    @Column(nullable = true, length = 100)
    private String diferenciador;

    @Column(nullable = true, length = 500)
    private String descricao;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal precoVenda;

    @Column(nullable = true, precision = 12, scale = 2)
    private BigDecimal custoUnitario;

    @Column(nullable = true)
    private LocalDate validade;

    @Column(nullable = true)
    private Instant arquivadoEm;

    @Version
    @Column(nullable = false)
    private Long versao;

    @Column(nullable = false, updatable = false)
    private UUID criadoPorId;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant criadoEm;

    protected Produto() {

    }

    public Produto(UUID contaId, UUID categoriaId, String corCard, String nome, String diferenciador, String descricao,
                   BigDecimal precoVenda, BigDecimal custoUnitario, LocalDate validade, UUID criadoPorId) {
        this.contaId = contaId;
        this.categoriaId = categoriaId;
        this.corCard = corCard;
        this.nome = nome;
        this.diferenciador = diferenciador;
        this.descricao = descricao;
        // D02 pendente: preço zero aceito provisoriamente
        this.precoVenda = emCentavos(precoVenda);
        this.custoUnitario = custoUnitario == null ? null : emCentavos(custoUnitario);
        this.validade = validade;
        this.criadoPorId = criadoPorId;
    }

    /** UC05: muda só a ficha atual; itens de venda guardam o próprio retrato (RT02). */
    public void editar(UUID categoriaId, String corCard, String nome, String diferenciador, String descricao,
                       BigDecimal precoVenda, BigDecimal custoUnitario, LocalDate validade) {
        this.categoriaId = categoriaId;
        this.corCard = corCard;
        this.nome = nome;
        this.diferenciador = diferenciador;
        this.descricao = descricao;
        this.precoVenda = emCentavos(precoVenda);
        this.custoUnitario = custoUnitario == null ? null : emCentavos(custoUnitario);
        this.validade = validade;
    }

    /** UC06: arquivamento lógico; o registro e seus vínculos históricos permanecem. */
    public void arquivar() {
        this.arquivadoEm = Instant.now();
    }

    /** Rejeita mais de duas casas decimais em vez de arredondar silenciosamente. */
    private static BigDecimal emCentavos(BigDecimal valor) {
        return valor.setScale(2, RoundingMode.UNNECESSARY);
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public UUID getCategoriaId() {
        return categoriaId;
    }

    public String getCorCard() { return corCard; }

    public String getNome() {
        return nome;
    }

    public String getDiferenciador() {
        return diferenciador;
    }

    public String getDescricao() {
        return descricao;
    }

    public BigDecimal getPrecoVenda() {
        return precoVenda;
    }

    public BigDecimal getCustoUnitario() {
        return custoUnitario;
    }

    public LocalDate getValidade() {
        return validade;
    }

    public Instant getArquivadoEm() {
        return arquivadoEm;
    }

    public Long getVersao() {
        return versao;
    }

    public UUID getCriadoPorId() {
        return criadoPorId;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

}
