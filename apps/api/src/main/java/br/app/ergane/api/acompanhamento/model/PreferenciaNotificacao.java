package br.app.ergane.api.acompanhamento.model;

import jakarta.persistence.*;

import java.util.UUID;

/** Preferência de aviso opcional (UC31); usuário ausente significa preferência da conta. D10 pendente. */
@Entity
@Table(name = "preferencias_notificacao")
public class PreferenciaNotificacao {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID contaId;

    @Column(nullable = true, updatable = false)
    private UUID usuarioId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 30)
    private TipoAviso tipo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private CanalNotificacao canal;

    @Column(nullable = false)
    private boolean habilitada;

    @Version
    @Column(nullable = false)
    private Long versao;

    protected PreferenciaNotificacao() {

    }

    public PreferenciaNotificacao(UUID contaId, UUID usuarioId, TipoAviso tipo, CanalNotificacao canal,
                                  boolean habilitada) {
        this.contaId = contaId;
        this.usuarioId = usuarioId;
        this.tipo = tipo;
        this.canal = canal;
        this.habilitada = habilitada;
    }

    public UUID getId() {
        return id;
    }

    public UUID getContaId() {
        return contaId;
    }

    public UUID getUsuarioId() {
        return usuarioId;
    }

    public TipoAviso getTipo() {
        return tipo;
    }

    public CanalNotificacao getCanal() {
        return canal;
    }

    public boolean isHabilitada() {
        return habilitada;
    }

    public Long getVersao() {
        return versao;
    }

}
