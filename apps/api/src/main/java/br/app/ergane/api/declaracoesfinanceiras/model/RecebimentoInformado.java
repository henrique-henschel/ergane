package br.app.ergane.api.declaracoesfinanceiras.model;

import br.app.ergane.api.compartilhado.model.FormaPagamento;
import br.app.ergane.api.compartilhado.model.Ocorrencia;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Valor que o vendedor declara ter recebido fora da Ergane; não é confirmação bancária (RT05). */
@Entity
@Table(name = "recebimentos_informados")
public class RecebimentoInformado {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = false, updatable = false)
    private UUID obrigacaoId;

    @Column(nullable = false, updatable = false)
    private UUID autorId;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal valor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = true, updatable = false, length = 20)
    private FormaPagamento formaInformada;

    @Embedded
    private Ocorrencia ocorrencia;

    /** D11 pendente: instante de registro de recebimentos informados offline. */
    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant registradoEm;

    protected RecebimentoInformado() {

    }

    public RecebimentoInformado(UUID contaId, UUID obrigacaoId, UUID autorId, BigDecimal valor,
                                FormaPagamento formaInformada, Ocorrencia ocorrencia) {
        this.contaId = contaId;
        this.obrigacaoId = obrigacaoId;
        this.autorId = autorId;
        this.valor = valor;
        this.formaInformada = formaInformada;
        this.ocorrencia = ocorrencia;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public UUID getObrigacaoId() {
        return obrigacaoId;
    }

    public UUID getAutorId() {
        return autorId;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public FormaPagamento getFormaInformada() {
        return formaInformada;
    }

    public Ocorrencia getOcorrencia() {
        return ocorrencia;
    }

    public Instant getRegistradoEm() {
        return registradoEm;
    }

}
