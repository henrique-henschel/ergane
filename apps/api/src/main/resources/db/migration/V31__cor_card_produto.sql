ALTER TABLE produtos
    ADD COLUMN cor_card VARCHAR(20);

ALTER TABLE produtos
    ADD CONSTRAINT ck_produtos_cor_card
        CHECK (cor_card IS NULL OR cor_card IN ('salgados', 'bebidas', 'doces', 'outros'));
