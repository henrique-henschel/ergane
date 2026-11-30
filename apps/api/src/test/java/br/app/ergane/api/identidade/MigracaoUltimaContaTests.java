package br.app.ergane.api.identidade;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class MigracaoUltimaContaTests {

    @Autowired
    private DataSource fonte;

    @Test
    void atualizaBancoNaV24PreservandoUsuariosESessoes() {
        var banco = new JdbcTemplate(fonte);
        String schema = "teste_uc01_" + UUID.randomUUID().toString().replace("-", "");
        UUID usuario = UUID.randomUUID();
        UUID conta = UUID.randomUUID();
        UUID sessao = UUID.randomUUID();

        try {
            Flyway.configure().dataSource(fonte).defaultSchema(schema).target("24").load().migrate();
            banco.update("INSERT INTO " + schema + ".usuarios (id, nome, email, senha_hash) VALUES (?, ?, ?, ?)",
                    usuario, "Usuário existente", "teste@example.test", "hash");
            banco.update("INSERT INTO " + schema + ".contas (id, nome) VALUES (?, ?)", conta, "Conta existente");
            banco.update("""
                    INSERT INTO %s.sessoes (id, usuario_id, token_acesso_id, refresh_token_hash,
                        criado_em, expira_em, limite_absoluto_em, conta_ativa_id)
                    VALUES (?, ?, ?, ?, now(), now() + interval '1 day', now() + interval '2 days', ?)
                    """.formatted(schema), sessao, usuario, UUID.randomUUID(), "0".repeat(64), conta);

            Flyway flyway = Flyway.configure().dataSource(fonte).defaultSchema(schema).target("25").load();
            assertThat(flyway.migrate().migrationsExecuted).isEqualTo(1);
            flyway.validate();

            assertThat(banco.queryForObject("SELECT ultima_conta_id FROM " + schema + ".usuarios WHERE id = ?",
                    UUID.class, usuario)).isNull();
            assertThat(banco.queryForObject("SELECT conta_ativa_id FROM " + schema + ".sessoes WHERE id = ?",
                    UUID.class, sessao)).isEqualTo(conta);
        } finally {
            banco.execute("DROP SCHEMA IF EXISTS " + schema + " CASCADE");
        }
    }

}
