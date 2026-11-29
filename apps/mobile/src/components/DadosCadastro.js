import { createContext, useContext } from 'react';

export const DadosCadastro = createContext(null);

export function useCadastro() {
  return useContext(DadosCadastro);
}
