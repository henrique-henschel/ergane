ALTER TABLE usuarios
    ADD COLUMN thiago_personalidade text NOT NULL DEFAULT 'AMIGAVEL',
    ADD COLUMN thiago_detalhadas boolean NOT NULL DEFAULT false,
    ADD COLUMN thiago_tecnica boolean NOT NULL DEFAULT false,
    ADD COLUMN thiago_exemplos boolean NOT NULL DEFAULT true,
    ADD COLUMN thiago_humor boolean NOT NULL DEFAULT true,
    ADD CONSTRAINT ck_usuarios_thiago_personalidade
        CHECK (thiago_personalidade IN ('AMIGAVEL', 'PROFISSIONAL', 'PROFESSOR'));
