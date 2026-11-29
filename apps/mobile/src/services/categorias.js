import { requisitarAutenticado } from './sessaoDev';

/** UC07: categorias da conta selecionada, ordenadas por nome. */
export function listarCategorias() {
  return requisitarAutenticado('/api/categorias');
}
