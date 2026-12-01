import { useEffect } from 'react';
import Animated, {
  Easing, FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withTiming,
} from 'react-native-reanimated';
import { movimento } from '../../theme';
import { useMovimentoReduzido } from '../hooks/useMovimentoReduzido';

const saida = Easing.bezier(...movimento.saida);
const rebote = Easing.bezier(...movimento.rebote);

/**
 * Entrada de bloco do V4: sobe 12 px + opacidade 0→1 em 500 ms; `indice` escalona a cada 60 ms.
 * Com "reduzir movimento", só a opacidade (sem deslocamento).
 */
export function Entrada({ indice = 0, children, style, desativada = false }) {
  const reduzir = useMovimentoReduzido();
  const progresso = useSharedValue(desativada ? 1 : 0);

  useEffect(() => {
    if (desativada) return;
    progresso.value = withDelay(
      Math.min(indice, 8) * movimento.escalonamento,
      withTiming(1, { duration: movimento.duracao.entrada, easing: saida }),
    );
  }, [desativada, indice, progresso]);

  const animado = useAnimatedStyle(() => ({
    opacity: progresso.value,
    transform: reduzir ? [] : [{ translateY: (1 - progresso.value) * movimento.entradaDeslocamento }],
  }));

  return <Animated.View style={[style, animado]}>{children}</Animated.View>;
}

/** Escala 0,3→1 com rebote (selo de sucesso, contador do carrinho). `chave` reinicia a animação. */
export function Rebote({ chave, children, style }) {
  const reduzir = useMovimentoReduzido();
  const escala = useSharedValue(reduzir ? 1 : 0.3);

  useEffect(() => {
    if (reduzir) return;
    escala.value = 0.3;
    escala.value = withTiming(1, { duration: movimento.duracao.rebote, easing: rebote });
  }, [chave, escala, reduzir]);

  const animado = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }] }));
  return <Animated.View style={[style, animado]}>{children}</Animated.View>;
}

/** Transições de layout (itens que entram, saem ou mudam de lugar) respeitando "reduzir movimento". */
export function useTransicoes() {
  const reduzir = useMovimentoReduzido();
  if (reduzir) return {};
  return {
    entering: FadeIn.duration(movimento.duracao.aba),
    exiting: FadeOut.duration(movimento.duracao.aba),
    layout: LinearTransition.duration(movimento.duracao.toque).easing(saida),
  };
}

export { saida as curvaSaida, rebote as curvaRebote };
