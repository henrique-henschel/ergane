package br.app.ergane.api.consistencia.model;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

/** Lembra uma operação já executada para que a repetição não gere efeito duplicado (RT03). */
@Entity
@Table(name = "operacoes_idempotentes")
public class OperacaoIdempotente {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = false, updatable = false, length = 100)
    private String chave;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 40)
    private TipoOperacao tipo;

    @Column(nullable = false, updatable = false, length = 128)
    private String hashConteudo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoOperacao estado;

    /** Identificador do registro produzido; polimórfico, sem FK. */
    @Column(nullable = true)
    private UUID resultadoId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = true)
    private String respostaCanonica;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant registradaEm;

    protected OperacaoIdempotente() {

    }

    public OperacaoIdempotente(UUID contaId, String chave, TipoOperacao tipo, String hashConteudo,
                               EstadoOperacao estado, UUID resultadoId, String respostaCanonica) {
        this.contaId = contaId;
        this.chave = chave;
        this.tipo = tipo;
        this.hashConteudo = hashConteudo;
        this.estado = estado;
        this.resultadoId = resultadoId;
        this.respostaCanonica = respostaCanonica;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public String getChave() {
        return chave;
    }

    public TipoOperacao getTipo() {
        return tipo;
    }

    public String getHashConteudo() {
        return hashConteudo;
    }

    public EstadoOperacao getEstado() {
        return estado;
    }

    public UUID getResultadoId() {
        return resultadoId;
    }

    public String getRespostaCanonica() {
        return respostaCanonica;
    }

    public Instant getRegistradaEm() {
        return registradaEm;
    }

}
