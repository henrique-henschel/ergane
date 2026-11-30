package br.app.ergane.api.identidade;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class MigracaoUltimaContaTests {
    private static final UUID CONTA_INICIAL = UUID.fromString("00000000-0000-0000-0000-000000000001");


    @Autowired
    private DataSource fonte;

    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    void atualizaBancoNaV24PreservandoUsuariosESessoes(boolean contaInicialEmUso) {
        var banco = new JdbcTemplate(fonte);
        String schema = "teste_uc01_" + UUID.randomUUID().toString().replace("-", "");
        UUID usuario = UUID.randomUUID();
        UUID conta = UUID.randomUUID();
        UUID contaAtiva = contaInicialEmUso ? CONTA_INICIAL : conta;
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
                    """.formatted(schema), sessao, usuario, UUID.randomUUID(), "0".repeat(64), contaAtiva);

            Flyway flyway = Flyway.configure().dataSource(fonte).defaultSchema(schema).target("26").load();
            assertThat(flyway.migrate().migrationsExecuted).isEqualTo(2);
            flyway.validate();

            assertThat(banco.queryForObject("SELECT ultima_conta_id FROM " + schema + ".usuarios WHERE id = ?",
                    UUID.class, usuario)).isNull();
            assertThat(banco.queryForObject("SELECT conta_ativa_id FROM " + schema + ".sessoes WHERE id = ?",
                    UUID.class, sessao)).isEqualTo(contaAtiva);
            assertThat(banco.queryForList("SELECT id FROM " + schema + ".contas", UUID.class))
                    .containsExactlyInAnyOrder(contaInicialEmUso ? new UUID[] {conta, CONTA_INICIAL} : new UUID[] {conta});
        } finally {
            banco.execute("DROP SCHEMA IF EXISTS " + schema + " CASCADE");
        }
    }

}
