ALTER TABLE usuarios
    ADD COLUMN ultima_conta_id UUID,
    ADD CONSTRAINT fk_usuarios_ultima_conta
        FOREIGN KEY (ultima_conta_id) REFERENCES contas (id) ON DELETE SET NULL;
