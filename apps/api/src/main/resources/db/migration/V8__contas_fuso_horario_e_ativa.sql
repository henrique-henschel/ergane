-- Completa a Conta do diagrama de classes (fusoHorario, ativa, criadaEm)

-- D02 pendente: fuso padrão America/Sao_Paulo até a decisão de fuso por conta
ALTER TABLE contas
    ADD COLUMN fuso_horario VARCHAR(64) NOT NULL DEFAULT 'America/Sao_Paulo',
    ADD COLUMN ativa BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE contas
    ADD CONSTRAINT ck_contas_fuso_horario_preenchido CHECK (btrim(fuso_horario) <> '');

ALTER TABLE contas RENAME COLUMN criado_em TO criada_em;
