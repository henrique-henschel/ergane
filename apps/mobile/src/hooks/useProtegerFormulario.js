import { useRef, useState } from 'react';
import { usePreventRemove } from 'expo-router';
import { Alert } from 'react-native';

export function useProtegerFormulario({ alterado, ocupado, fecharSobreposicao }) {
  const [saidaConfirmada, definirSaidaConfirmada] = useState(false);
  const alertaAberto = useRef(false);
  const liberar = usePreventRemove(
    !saidaConfirmada && (alterado || ocupado || Boolean(fecharSobreposicao)),
    ({ repeat }) => {
      if (ocupado) return;
      if (fecharSobreposicao) {
        fecharSobreposicao();
        return;
      }
      if (alertaAberto.current) return;

      alertaAberto.current = true;
      const fecharAlerta = () => { alertaAberto.current = false; };
      Alert.alert('Descartar alterações?', 'Se sair agora, as alterações deste formulário serão perdidas.', [
        { text: 'Continuar editando', style: 'cancel', onPress: fecharAlerta },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            fecharAlerta();
            definirSaidaConfirmada(true);
            repeat();
          },
        },
      ], { cancelable: true, onDismiss: fecharAlerta });
    },
  );

  return () => {
    definirSaidaConfirmada(true);
    liberar();
  };
}
