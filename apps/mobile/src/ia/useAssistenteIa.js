import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useSessao } from '../auth/ProvedorSessao';
import { criarClienteChat, ROTA_CHAT_IA, SUBPROTOCOLO_CHAT_IA } from '../services/chatIa';

const estadoInicial = {
  situacao: 'conectando',
  mensagens: [],
  gerando: false,
  geracaoId: null,
  erroConexao: null,
  aviso: null,
};

export function useAssistenteIa() {
  const sessao = useSessao();
  const contaId = sessao.conta?.contaId;
  const conectarWebSocket = sessao.conectarWebSocket;
  const cliente = useRef(null);
  const [estado, definirEstado] = useState(estadoInicial);

  useEffect(() => {
    if (sessao.estado !== 'autorizado' || !contaId) return undefined;

    const atual = criarClienteChat({
      abrirSocket: () => conectarWebSocket(ROTA_CHAT_IA, SUBPROTOCOLO_CHAT_IA, contaId),
      criarId: Crypto.randomUUID,
      aoAtualizar: definirEstado,
    });
    cliente.current = atual;
    atual.iniciar();

    let foiParaSegundoPlano = false;
    const inscricao = AppState.addEventListener('change', (situacao) => {
      if (situacao === 'background') {
        foiParaSegundoPlano = true;
        atual.suspender();
      } else if (situacao === 'active' && foiParaSegundoPlano) {
        foiParaSegundoPlano = false;
        atual.reativar();
      }
    });

    return () => {
      inscricao.remove();
      atual.fechar();
      if (cliente.current === atual) cliente.current = null;
    };
  }, [sessao.estado, contaId, conectarWebSocket]);

  return {
    ...estado,
    enviar: (texto) => cliente.current?.enviar(texto) ?? false,
    cancelar: () => cliente.current?.cancelar() ?? false,
    reconectar: () => cliente.current?.reconectar(),
  };
}
