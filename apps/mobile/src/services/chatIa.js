export const ROTA_CHAT_IA = '/ws/inteligencia';
export const SUBPROTOCOLO_CHAT_IA = 'ergane.ai.v1';

const mensagensDeErro = {
  IA_INDISPONIVEL: 'O assistente está indisponível no momento. Tente novamente mais tarde.',
  GERACAO_EM_ANDAMENTO: 'Aguarde a resposta atual terminar ou cancele-a.',
  GERACAO_NAO_ENCONTRADA: 'Não foi possível cancelar esta resposta.',
  TEXTO_INVALIDO: 'A mensagem precisa ter até 2.000 caracteres.',
  GERACAO_CANCELADA: 'Resposta cancelada.',
  TEMPO_ESGOTADO: 'O assistente demorou demais. Tente enviar novamente.',
  LIMITE_PROVEDOR: 'O assistente atingiu um limite temporário. Tente mais tarde.',
  FALHA_PROVEDOR: 'Não foi possível gerar uma resposta. Tente novamente.',
};

export function mensagemDeErroChat(codigo) {
  return mensagensDeErro[codigo] ?? 'Não foi possível concluir a mensagem. Tente novamente.';
}

export function lerEventoChat(texto) {
  if (typeof texto !== 'string') return null;
  try {
    const evento = JSON.parse(texto);
    if (!evento || evento.version !== 1 || typeof evento.type !== 'string') return null;
    return evento;
  } catch {
    return null;
  }
}

export function criarClienteChat({
  abrirSocket,
  criarId,
  aoAtualizar = () => {},
  agendar = setTimeout,
  cancelarAgendamento = clearTimeout,
  iniciarIntervalo = setInterval,
  cancelarIntervalo = clearInterval,
}) {
  let situacao = 'desconectado';
  let mensagens = [];
  let socket = null;
  let geracao = null;
  let erroConexao = null;
  let aviso = null;
  let tentativas = 0;
  let encerrado = false;
  let suspenso = false;
  let prontoAntes = false;
  let idTentativa = 0;
  let temporizadorConexao = null;
  let temporizadorReconexao = null;
  let pulsacao = null;
  const mensagensPorPedido = new Map();

  function publicar() {
    aoAtualizar({
      situacao,
      mensagens: mensagens.map((mensagem) => ({ ...mensagem })),
      gerando: Boolean(geracao),
      geracaoId: geracao?.id ?? null,
      erroConexao,
      aviso,
    });
  }

  function limparTemporizador(ref) {
    if (ref) cancelarAgendamento(ref);
  }

  function limparPulsacao() {
    if (pulsacao) cancelarIntervalo(pulsacao);
    pulsacao = null;
  }

  function enviarJson(candidato, evento) {
    if (!candidato || candidato.readyState !== 1) return false;
    try {
      candidato.send(JSON.stringify(evento));
      return true;
    } catch {
      return false;
    }
  }

  function encerrarGeracao(texto, estado = 'interrompida') {
    if (!geracao) return;
    const atual = geracao;
    mensagens = mensagens.map((mensagem) => mensagem.id === atual.respostaId
      ? { ...mensagem, estado, erro: texto }
      : mensagem);
    geracao = null;
  }

  function tratarEvento(evento) {
    if (!evento || encerrado) return;
    if (evento.type === 'connection.ready') {
      limparTemporizador(temporizadorConexao);
      temporizadorConexao = null;
      const reconectou = prontoAntes;
      situacao = 'conectado';
      erroConexao = null;
      tentativas = 0;
      prontoAntes = true;
      aviso = reconectou
        ? 'Conexão retomada. O contexto anterior não foi recuperado; o histórico não fica salvo.'
        : null;
      limparPulsacao();
      pulsacao = iniciarIntervalo(() => {
        if (socket) enviarJson(socket, {
          version: 1,
          type: 'system.ping',
          requestId: criarId(),
        });
      }, 20000);
      publicar();
      return;
    }

    if (evento.type === 'connection.error') {
      const id = mensagensPorPedido.get(evento.requestId);
      const texto = mensagemDeErroChat(evento.errorCode);
      if (id) {
        mensagens = mensagens.map((mensagem) => mensagem.id === id
          ? { ...mensagem, estado: 'falhou', erro: texto }
          : mensagem);
        mensagensPorPedido.delete(evento.requestId);
      }
      if (geracao?.pedido === evento.requestId) {
        encerrarGeracao(texto, 'falhou');
        mensagensPorPedido.delete(evento.requestId);
      }
      erroConexao = evento.errorCode === 'IA_INDISPONIVEL' ? texto : null;
      aviso = erroConexao;
      if (evento.errorCode === 'IA_INDISPONIVEL') {
        limparPulsacao();
        const indisponivel = socket;
        socket = null;
        if (indisponivel) indisponivel.close(1000, 'Assistente indisponível');
        situacao = 'indisponivel';
      }
      publicar();
      return;
    }

    if (evento.type === 'chat.message.accepted') {
      const mensagemId = evento.inReplyTo;
      const pergunta = mensagens.find((item) => item.id === mensagemId && item.tipo === 'usuario');
      if (!pergunta || !evento.generationId || geracao) return;
      mensagens = mensagens.map((item) => item.id === mensagemId ? { ...item, estado: 'enviada' } : item);
      const respostaId = criarId();
      geracao = {
        pedido: evento.requestId,
        mensagemId,
        id: evento.generationId,
        respostaId,
        sequencia: 0,
      };
      mensagens = [...mensagens, { id: respostaId, tipo: 'assistente', texto: '', estado: 'gerando', erro: null }];
      aviso = null;
      publicar();
      return;
    }

    if (!geracao || evento.requestId !== geracao.pedido || evento.generationId !== geracao.id) return;

    if (evento.type === 'chat.response.delta') {
      const sequencia = evento.sequence;
      const texto = evento.payload?.text;
      if (!Number.isInteger(sequencia) || sequencia !== geracao.sequencia + 1 || typeof texto !== 'string') {
        encerrarGeracao('A resposta chegou fora de ordem. Envie uma nova mensagem para continuar.', 'falhou');
        aviso = 'Parte da resposta não chegou. A mensagem não foi reenviada.';
        publicar();
        return;
      }
      geracao.sequencia = sequencia;
      mensagens = mensagens.map((mensagem) => mensagem.id === geracao.respostaId
        ? { ...mensagem, texto: mensagem.texto + texto }
        : mensagem);
      publicar();
      return;
    }

    if (evento.type === 'chat.response.completed') {
      mensagens = mensagens.map((mensagem) => mensagem.id === geracao.respostaId
        ? { ...mensagem, estado: 'concluida' }
        : mensagem);
      mensagensPorPedido.delete(geracao.pedido);
      geracao = null;
      publicar();
      return;
    }

    if (evento.type === 'chat.response.failed') {
      encerrarGeracao(mensagemDeErroChat(evento.errorCode), 'falhou');
      mensagensPorPedido.delete(evento.requestId);
      publicar();
    }
  }

  function agendarReconexao() {
    if (encerrado || suspenso || temporizadorReconexao) return;
    if (tentativas >= 4) {
      situacao = 'desconectado';
      erroConexao = 'Não foi possível conectar ao assistente. Verifique a internet e tente novamente.';
      publicar();
      return;
    }
    const atraso = Math.min(1000 * (2 ** tentativas), 8000);
    tentativas += 1;
    situacao = 'reconectando';
    temporizadorReconexao = agendar(() => {
      temporizadorReconexao = null;
      conectar();
    }, atraso);
    publicar();
  }

  function interromperConexao(texto) {
    if (geracao) {
      const pedido = geracao.pedido;
      encerrarGeracao(texto, 'interrompida');
      mensagensPorPedido.delete(pedido);
    }
    erroConexao = texto;
    limparPulsacao();
  }

  function conectar() {
    if (encerrado || suspenso || socket || situacao === 'conectando') return;
    situacao = tentativas ? 'reconectando' : 'conectando';
    erroConexao = null;
    publicar();
    const atual = ++idTentativa;
    Promise.resolve().then(abrirSocket).then((candidato) => {
      if (encerrado || suspenso || atual !== idTentativa) {
        candidato.close(1000, 'Conexão encerrada');
        return;
      }
      socket = candidato;
      temporizadorConexao = agendar(() => {
        temporizadorConexao = null;
        if (socket === candidato && situacao !== 'conectado') candidato.close();
      }, 12000);
      candidato.onmessage = (evento) => tratarEvento(lerEventoChat(evento.data));
      candidato.onerror = () => {
        if (socket === candidato && situacao !== 'conectado') {
          erroConexao = 'Não foi possível conectar ao assistente. Tentando novamente.';
          publicar();
        }
      };
      candidato.onclose = (evento) => {
        if (socket !== candidato) return;
        socket = null;
        limparTemporizador(temporizadorConexao);
        temporizadorConexao = null;
        limparPulsacao();
        if (encerrado) return;
        const bloqueio = evento?.code === 4403
          ? 'A conta ativa mudou. Confira o negócio selecionado e tente novamente.'
          : evento?.code === 4401
            ? 'Sua sessão não está mais válida. Entre novamente para usar o assistente.'
            : 'A conexão foi interrompida. A mensagem não será enviada novamente.';
        interromperConexao(bloqueio);
        if (evento?.code === 4401 || evento?.code === 4403) {
          situacao = 'indisponivel';
          publicar();
        } else {
          agendarReconexao();
        }
      };
    }).catch((erro) => {
      if (encerrado || suspenso || atual !== idTentativa) return;
      if (erro?.status === 401 || erro?.permanente) {
        situacao = 'indisponivel';
        erroConexao = erro.message || 'Não foi possível autenticar a conexão do assistente.';
        publicar();
        return;
      }
      agendarReconexao();
    });
  }

  function iniciar() {
    conectar();
  }

  function enviar(texto) {
    const conteudo = typeof texto === 'string' ? texto.trim() : '';
    if (!conteudo || conteudo.length > 2000 || geracao || mensagensPorPedido.size > 0
      || situacao !== 'conectado' || !socket) return false;
    const mensagemId = criarId();
    const pedido = criarId();
    if (!enviarJson(socket, {
      version: 1,
      type: 'chat.message.send',
      requestId: pedido,
      messageId: mensagemId,
      payload: { text: conteudo },
    })) {
      aviso = 'A mensagem ficou no campo porque não foi possível enviá-la.';
      publicar();
      return false;
    }
    mensagens = [...mensagens, { id: mensagemId, pedido, tipo: 'usuario', texto: conteudo, estado: 'enviando' }];
    mensagensPorPedido.set(pedido, mensagemId);
    aviso = null;
    publicar();
    return true;
  }

  function cancelar() {
    if (!geracao || situacao !== 'conectado' || !socket) return false;
    if (!enviarJson(socket, {
      version: 1,
      type: 'chat.response.cancel',
      requestId: criarId(),
      generationId: geracao.id,
    })) return false;
    mensagens = mensagens.map((mensagem) => mensagem.id === geracao.respostaId
      ? { ...mensagem, estado: 'cancelando' }
      : mensagem);
    publicar();
    return true;
  }

  function reconectar() {
    if (encerrado || suspenso) return;
    limparTemporizador(temporizadorReconexao);
    temporizadorReconexao = null;
    tentativas = 0;
    situacao = 'desconectado';
    erroConexao = null;
    conectar();
  }

  function suspender() {
    suspenso = true;
    idTentativa += 1;
    limparTemporizador(temporizadorConexao);
    limparTemporizador(temporizadorReconexao);
    temporizadorConexao = null;
    temporizadorReconexao = null;
    limparPulsacao();
    if (socket) {
      const atual = socket;
      socket = null;
      atual.close(1000, 'Aplicativo em segundo plano');
    }
    if (geracao) interromperConexao('A resposta foi interrompida ao sair do aplicativo.');
    situacao = 'pausado';
    publicar();
  }

  function reativar() {
    if (encerrado || !suspenso) return;
    suspenso = false;
    situacao = 'desconectado';
    conectar();
  }

  function fechar() {
    if (encerrado) return;
    encerrado = true;
    idTentativa += 1;
    limparTemporizador(temporizadorConexao);
    limparTemporizador(temporizadorReconexao);
    limparPulsacao();
    const atual = socket;
    socket = null;
    if (atual) atual.close(1000, 'Assistente fechado');
    geracao = null;
    mensagensPorPedido.clear();
  }

  return { iniciar, enviar, cancelar, reconectar, suspender, reativar, fechar };
}
