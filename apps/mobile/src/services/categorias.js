/**
 * UC07: categorias do negócio selecionado, ordenadas por nome.
 * `requisitar` é o da sessão do UC01 (useSessao().requisitar).
 */
export function listarCategorias(requisitar) {
  return requisitar('/api/categorias');
}
