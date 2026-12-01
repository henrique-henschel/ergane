import * as Haptics from 'expo-haptics';
import { Platform, Pressable } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { movimento, opacidade } from '../../theme';
import { useMovimentoReduzido } from '../hooks/useMovimentoReduzido';

const PressableAnimado = Animated.createAnimatedComponent(Pressable);
const curva = Easing.bezier(...movimento.saida);

/** Toque leve (seleção) ou de confirmação. Silencioso no web e quando o aparelho não suporta. */
export function vibrar(tipo = 'selecao') {
  if (Platform.OS === 'web') return;
  const acao = tipo === 'sucesso'
    ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : tipo === 'impacto' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) : Haptics.selectionAsync();
  acao.catch(() => {});
}

/**
 * Pressable do Ergane: escala 0,97 + opacidade 0,76 enquanto pressionado (200 ms, curva de saída).
 * `haptico` dispara `vibrar()` ao tocar. `escala={false}` mantém só a opacidade (linhas de lista).
 */
export function Tocavel({ style, children, haptico, escala = true, onPressIn, onPressOut, onPress, disabled, ...props }) {
  const reduzir = useMovimentoReduzido();
  const pressao = useSharedValue(0);
  const animado = useAnimatedStyle(() => ({
    opacity: 1 - pressao.value * (1 - opacidade.pressionado),
    transform: escala && !reduzir ? [{ scale: 1 - pressao.value * (1 - movimento.toqueEscala) }] : [],
  }));
  const animar = (valor) => {
    pressao.value = withTiming(valor, { duration: movimento.duracao.toque, easing: curva });
  };

  return (
    <PressableAnimado
      {...props}
      disabled={disabled}
      onPressIn={(evento) => { animar(1); onPressIn?.(evento); }}
      onPressOut={(evento) => { animar(0); onPressOut?.(evento); }}
      onPress={(evento) => {
        if (haptico) vibrar(haptico === true ? 'selecao' : haptico);
        onPress?.(evento);
      }}
      style={[style, animado]}
    >
      {children}
    </PressableAnimado>
  );
}
