CREATE UNIQUE INDEX uq_metas_vendas_diaria_conta
    ON metas_vendas (conta_id, inicio) WHERE inicio = fim;
