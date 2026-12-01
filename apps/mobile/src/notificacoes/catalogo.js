export const canais = {
  avisos: { id: 'avisos', nome: 'Avisos da Ergane' },
  sincronizacao: { id: 'sincronizacao-vendas', nome: 'Sincronização de vendas' },
};

export const notificacoes = {
  teste: {
    canal: { id: 'teste-desenvolvedor', nome: 'Testes do desenvolvedor', teste: true },
    titulo: 'Notificação de teste',
    corpo: 'A Ergane conseguiu enviar uma notificação neste aparelho.',
  },
  aviso: {
    canal: canais.avisos,
    titulo: 'Aviso da Ergane',
    corpo: 'Abra a Ergane para consultar a justificativa.',
  },
  vendaOfflineSincronizada: {
    canal: canais.sincronizacao,
    titulo: 'Venda sincronizada',
    corpo: 'Uma venda feita sem conexão foi registrada.',
  },
};
