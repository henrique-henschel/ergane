package br.app.ergane.api.identidade.model;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, columnDefinition = "text")
    private String nome;

    @Column(nullable = false, columnDefinition = "text")
    private String email;

    @JsonIgnore
    @Column(nullable = false, columnDefinition = "text")
    private String senhaHash;

    @Column(nullable = false)
    private boolean ativo = true;

    @Column(nullable = true)
    private Instant emailVerificadoEm;

    @Column(name = "ultima_conta_id")
    private UUID ultimaContaId;

    @JsonIgnore
    @Embedded
    private PreferenciasThiago preferenciasThiago = PreferenciasThiago.PADRAO;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant criadoEm;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant atualizadoEm;

    protected Usuario() {

    }

    public Usuario(String nome, String email, String senhaHash) {
        renomear(nome);
        String emailNormalizado = email == null ? null : email.trim();
        if (emailNormalizado == null || emailNormalizado.isBlank()) {
            throw new IllegalArgumentException("O email do usuário é obrigatório.");
        }
        this.email = emailNormalizado;
        this.senhaHash = senhaHash;
    }

    public UUID getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public void renomear(String nome) {
        if (nome == null || nome.isBlank()) {
            throw new IllegalArgumentException("O nome do usuário é obrigatório.");
        }
        this.nome = nome;
    }

    public String getEmail() {
        return email;
    }

    @JsonIgnore
    public String getSenhaHash() {
        return senhaHash;
    }

    public boolean isAtivo() {
        return ativo;
    }

    public Instant getEmailVerificadoEm() {
        return emailVerificadoEm;
    }

    public void registrarUltimaConta(UUID contaId) {
        this.ultimaContaId = contaId;
    }

    @JsonIgnore
    public PreferenciasThiago getPreferenciasThiago() {
        return preferenciasThiago;
    }

    public void atualizarPreferenciasThiago(PreferenciasThiago preferencias) {
        this.preferenciasThiago = preferencias;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }

}
