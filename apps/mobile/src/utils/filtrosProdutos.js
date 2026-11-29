/**
 * UC04: filtros da tela Produtos. Ficam no App (fora da tela) para sobreviver à ida ao detalhe
 * e à volta (CA3). `categoria`: 'todas' | 'sem' | id da categoria.
 * `situacaoQuantidade`: null | SEM_ACOMPANHAMENTO | SALDO_DESCONHECIDO | SEM_SALDO | COM_SALDO.
 */
export const FILTROS_PRODUTOS_INICIAIS = Object.freeze({
  nome: '',
  categoria: 'todas',
  situacaoQuantidade: null,
  ordem: 'az',
});

export const TAMANHO_PAGINA_PRODUTOS = 20;

/** Monta o caminho de GET /api/produtos; filtros vazios não são enviados. */
export function montarConsultaProdutos(filtros = FILTROS_PRODUTOS_INICIAIS, pagina = 0,
  tamanho = TAMANHO_PAGINA_PRODUTOS) {
  const parametros = new URLSearchParams();
  const nome = (filtros.nome || '').trim();
  if (nome) parametros.set('nome', nome);
  if (filtros.categoria === 'sem') {
    parametros.set('semCategoria', 'true');
  } else if (filtros.categoria && filtros.categoria !== 'todas') {
    parametros.set('categoriaId', filtros.categoria);
  }
  if (filtros.situacaoQuantidade) parametros.set('situacaoQuantidade', filtros.situacaoQuantidade);
  if (filtros.ordem === 'za') parametros.set('ordem', 'za');
  parametros.set('pagina', String(pagina));
  parametros.set('tamanho', String(tamanho));
  return `/api/produtos?${parametros.toString()}`;
}

export function filtrosProdutosAtivos(filtros = FILTROS_PRODUTOS_INICIAIS) {
  return Boolean((filtros.nome || '').trim())
    || (filtros.categoria && filtros.categoria !== 'todas')
    || Boolean(filtros.situacaoQuantidade);
}
