package br.app.ergane.api.identidade.model;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.time.ZoneId;
import java.util.UUID;

@Entity
@Table(name = "contas")
public class Conta {

    /** D02 pendente: fuso padrão até a decisão de fuso configurável por conta. */
    public static final ZoneId FUSO_HORARIO_PADRAO = ZoneId.of("America/Sao_Paulo");

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String nome;

    @Column(nullable = false, length = 64)
    private ZoneId fusoHorario = FUSO_HORARIO_PADRAO;

    @Column(nullable = false)
    private boolean ativa = true;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant criadaEm;

    protected Conta() {

    }

    public Conta(String nome) {
        renomear(nome);
    }

    public void renomear(String nome) {
        if (nome == null || nome.isBlank()) {
            throw new IllegalArgumentException("O nome da conta é obrigatório.");
        }
        if (nome.codePointCount(0, nome.length()) > 100) {
            throw new IllegalArgumentException("O nome da conta deve ter no máximo 100 caracteres.");
        }
        this.nome = nome;
    }

    public UUID getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public ZoneId getFusoHorario() {
        return fusoHorario;
    }

    public boolean isAtiva() {
        return ativa;
    }

    public Instant getCriadaEm() {
        return criadaEm;
    }

}
