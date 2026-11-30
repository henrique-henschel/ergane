import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** true quando o sistema pede menos movimento (desliga animações de transição). */
export function useMovimentoReduzido() {
  const [movimentoReduzido, definirMovimentoReduzido] = useState(false);

  useEffect(() => {
    let ativo = true;
    AccessibilityInfo.isReduceMotionEnabled().then((valor) => {
      if (ativo) definirMovimentoReduzido(valor);
    }).catch(() => {});
    const inscricao = AccessibilityInfo.addEventListener('reduceMotionChanged', definirMovimentoReduzido);
    return () => {
      ativo = false;
      inscricao.remove();
    };
  }, []);

  return movimentoReduzido;
}
