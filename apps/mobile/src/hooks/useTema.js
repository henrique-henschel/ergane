import { useColorScheme } from 'react-native';
import { temaAtual, temas } from '../../theme';

/** Tokens de cor do tema do sistema (claro ou escuro). */
export function useTema() {
  return temaAtual(useColorScheme());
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
