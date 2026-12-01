export function criarApiAjustes(requisitar, contaId) {
  const conta = `/api/contas/${encodeURIComponent(contaId)}`;
  const chamar = (caminho, opcoes) => requisitar(caminho, { ...opcoes, contaEsperada: contaId });
  const salvar = (caminho, corpo) => chamar(caminho, { metodo: 'PUT', corpo });
  const revogar = (caminho, senha) => chamar(caminho, { metodo: 'POST', corpo: { senha } });

  return {
    perfil: () => chamar('/api/perfil'),
    salvarPerfil: (nome) => salvar('/api/perfil', { nome }),
    thiago: () => chamar('/api/perfil/thiago'),
    salvarThiago: (preferencias) => salvar('/api/perfil/thiago', preferencias),
    conta: () => chamar(conta),
    salvarConta: (nome) => salvar(conta, { nome }),
    equipe: () => chamar(`${conta}/acessos`),
    removerAcesso: (id, senha) => revogar(`${conta}/acessos/${encodeURIComponent(id)}/revogar`, senha),
    dispositivos: () => chamar('/api/sessoes'),
    removerSessao: (id, senha) => revogar(`/api/sessoes/${encodeURIComponent(id)}/revogar`, senha),
    metaDia: ({ sinal } = {}) => chamar('/api/vendas/metas/diaria', { sinal }),
    salvarMetaDia: (dados) => salvar('/api/vendas/metas/diaria', dados),
  };
}
