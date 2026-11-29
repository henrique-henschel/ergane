/**
 * UC07: categorias do negócio selecionado. `requisitar` é o da sessão do UC01 (useSessao().requisitar).
 * Cada categoria: { id, nome, versao, quantidadeProdutos, criadoEm, atualizadoEm }.
 */

/** Ordenadas por nome; `quantidadeProdutos` conta só produtos ativos. */
export function listarCategorias(requisitar) {
  return requisitar('/api/categorias');
}

export function criarCategoria(requisitar, nome) {
  return requisitar('/api/categorias', { metodo: 'POST', corpo: { nome } });
}

/** Envia a versão lida; se outra pessoa alterou antes, a API responde 409 e nada é sobrescrito (RT03). */
export function renomearCategoria(requisitar, categoria, nome) {
  return requisitar(`/api/categorias/${encodeURIComponent(categoria.id)}`, {
    metodo: 'PUT',
    corpo: { nome, versao: categoria.versao },
  });
}

/** Só funciona para categoria sem produtos (inclusive arquivados); senão a API responde 409. */
export function excluirCategoria(requisitar, id) {
  return requisitar(`/api/categorias/${encodeURIComponent(id)}`, { metodo: 'DELETE' });
}
