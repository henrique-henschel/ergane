import { temas } from '../../theme';
import { useTema as useAparenciaTema } from '../ajustes/ProvedorAparencia';

/** Tokens de cor da aparência selecionada (ou do sistema). */
export function useTema() {
  return useAparenciaTema();
}

/**
 * Cria um hook de estilos a partir de uma fábrica `(tema) => StyleSheet.create(...)`.
 * As duas versões (clara e escura) são criadas uma vez só, ao carregar o módulo.
 */
export function criarUseEstilos(fabrica) {
  const porTema = { claro: fabrica(temas.claro), escuro: fabrica(temas.escuro) };
  return function useEstilos() {
    return porTema[useTema().nome];
  };
}
