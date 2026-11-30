-- A V2 já foi aplicada em instalações existentes. Remova apenas a conta inicial sem uso.
DO $$
BEGIN
    DELETE FROM contas
    WHERE id = '00000000-0000-0000-0000-000000000001'
      AND nome = 'Negocio de Teste'
      AND NOT EXISTS (SELECT 1 FROM usuarios WHERE ultima_conta_id = contas.id);
EXCEPTION
    WHEN foreign_key_violation THEN
        -- Preserve a conta se houver registros vinculados.
        NULL;
END;
$$;
