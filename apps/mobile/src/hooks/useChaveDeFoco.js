import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/**
 * Muda a cada vez que a rota volta a ficar em foco (não na primeira vez). Usada como `key` da tela
 * para ela recarregar ao voltar de outra tela, como acontecia quando cada tela era montada de novo
 * no App.js antigo (ex.: Produtos depois de arquivar ou editar um produto).
 */
export function useChaveDeFoco() {
  const [chave, definirChave] = useState(0);
  const primeiroFoco = useRef(true);

  useFocusEffect(useCallback(() => {
    if (primeiroFoco.current) {
      primeiroFoco.current = false;
      return;
    }
    definirChave((atual) => atual + 1);
  }, []));

  return chave;
}
