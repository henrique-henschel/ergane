ALTER TABLE vendas
    ADD COLUMN localizacao_latitude NUMERIC(7,5),
    ADD COLUMN localizacao_longitude NUMERIC(8,5),
    ADD COLUMN localizacao_precisao_metros NUMERIC(5,1),
    ADD COLUMN localizacao_capturada_em TIMESTAMPTZ,
    ADD CONSTRAINT ck_vendas_localizacao CHECK (
        (localizacao_latitude IS NULL AND localizacao_longitude IS NULL
            AND localizacao_precisao_metros IS NULL AND localizacao_capturada_em IS NULL)
        OR
        (localizacao_latitude IS NOT NULL AND localizacao_longitude IS NOT NULL
            AND localizacao_precisao_metros IS NOT NULL AND localizacao_capturada_em IS NOT NULL
            AND localizacao_latitude BETWEEN -90 AND 90
            AND localizacao_longitude BETWEEN -180 AND 180
            AND localizacao_precisao_metros > 0 AND localizacao_precisao_metros <= 1000)
    );
