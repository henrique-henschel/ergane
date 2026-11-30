import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export function useConsultaDeTela(consultar) {
  const [consulta, definirConsulta] = useState(null);
  const [revisao, definirRevisao] = useState(0);

  useFocusEffect(useCallback(() => {
    const controle = new AbortController();
    const publicar = (resultado) => {
      if (!controle.signal.aborted) definirConsulta({ consultar, revisao, ...resultado });
    };
    Promise.resolve().then(() => consultar(controle.signal)).then(
      (dados) => publicar({ dados }),
      (erro) => publicar({ erro }),
    );
    return () => controle.abort();
  }, [consultar, revisao]));

  const atual = consulta?.consultar === consultar && consulta.revisao === revisao ? consulta : null;
  return { dados: atual?.dados, erro: atual?.erro, carregando: !atual, recarregar: () => definirRevisao((valor) => valor + 1) };
}
