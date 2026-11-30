import assert from 'node:assert/strict';
import test from 'node:test';
import { criarClienteChat, lerEventoChat, mensagemDeErroChat } from '../src/services/chatIa.js';

class SocketFalso {
  readyState = 0;
  enviados = [];
  onmessage;
  onclose;
  onerror;

  send(texto) {
    if (this.readyState !== 1) throw new Error('Conexão fechada');
    this.enviados.push(JSON.parse(texto));
  }

  receber(evento) {
    this.onmessage?.({ data: JSON.stringify(evento) });
  }

  abrir() {
    this.readyState = 1;
    this.receber({ version: 1, type: 'connection.ready' });
  }

  close(code = 1000) {
    this.readyState = 3;
    this.onclose?.({ code });
  }
}

function preparar() {
  const sockets = [];
  const agendamentos = [];
  const estados = [];
  let contador = 0;
  const cliente = criarClienteChat({
    abrirSocket: () => {
      const socket = new SocketFalso();
      sockets.push(socket);
      return socket;
    },
    criarId: () => `00000000-0000-4000-8000-${String(++contador).padStart(12, '0')}`,
    aoAtualizar: (estado) => estados.push(estado),
    agendar: (funcao, atraso) => {
      const registro = { funcao, atraso, cancelado: false };
      agendamentos.push(registro);
      return registro;
    },
    cancelarAgendamento: (registro) => { if (registro) registro.cancelado = true; },
    iniciarIntervalo: () => ({ intervalo: true }),
    cancelarIntervalo: () => {},
  });
  return { cliente, sockets, estados, agendamentos, estado: () => estados.at(-1) };
}

async function conectar(fixture) {
  fixture.cliente.iniciar();
  await Promise.resolve();
  await Promise.resolve();
  fixture.sockets[0].abrir();
  return fixture.sockets[0];
}

test('lê mensagens válidas e ignora eventos inválidos', () => {
  assert.deepEqual(lerEventoChat('{'), null);
  assert.deepEqual(lerEventoChat(JSON.stringify({ version: 2, type: 'connection.ready' })), null);
  assert.equal(lerEventoChat(JSON.stringify({ version: 1, type: 'connection.ready' })).type, 'connection.ready');
  assert.equal(mensagemDeErroChat('IA_INDISPONIVEL'), 'O assistente está indisponível no momento. Tente novamente mais tarde.');
});

test('envia texto sem duplicar, monta a resposta progressiva e respeita a sequência do servidor', async () => {
  const fixture = preparar();
  const socket = await conectar(fixture);

  assert.equal(fixture.cliente.enviar('  Como divulgar meus bolos?  '), true);
  const pedido = socket.enviados[0];
  assert.deepEqual(pedido, {
    version: 1,
    type: 'chat.message.send',
    requestId: pedido.requestId,
    messageId: pedido.messageId,
    payload: { text: 'Como divulgar meus bolos?' },
  });
  assert.equal(fixture.cliente.enviar('repetir'), false);
  socket.receber({
    version: 1,
    type: 'chat.message.accepted',
    requestId: pedido.requestId,
    conversationId: 'conversa-1',
    generationId: 'geracao-1',
    inReplyTo: pedido.messageId,
  });
  socket.receber({ version: 1, type: 'chat.response.delta', requestId: pedido.requestId,
    generationId: 'geracao-1', sequence: 1, payload: { text: 'Você pode começar ' } });
  socket.receber({ version: 1, type: 'chat.response.delta', requestId: pedido.requestId,
    generationId: 'geracao-1', sequence: 2, payload: { text: 'pelas feiras do bairro.' } });

  assert.equal(fixture.estado().gerando, true);
  assert.equal(fixture.estado().mensagens.at(-1).texto, 'Você pode começar pelas feiras do bairro.');
  socket.receber({ version: 1, type: 'chat.response.completed', requestId: pedido.requestId,
    generationId: 'geracao-1', sequence: 2 });
  assert.equal(fixture.estado().gerando, false);
  assert.equal(fixture.estado().mensagens.at(-1).estado, 'concluida');
  fixture.cliente.fechar();
});

test('permite cancelar a geração identificada e apresenta a falha do backend', async () => {
  const fixture = preparar();
  const socket = await conectar(fixture);
  fixture.cliente.enviar('Ajude com divulgação');
  const pedido = socket.enviados[0];
  socket.receber({ version: 1, type: 'chat.message.accepted', requestId: pedido.requestId,
    generationId: 'geracao-2', inReplyTo: pedido.messageId });

  assert.equal(fixture.cliente.cancelar(), true);
  assert.deepEqual(socket.enviados[1], {
    version: 1,
    type: 'chat.response.cancel',
    requestId: socket.enviados[1].requestId,
    generationId: 'geracao-2',
  });
  assert.equal(fixture.estado().mensagens.at(-1).estado, 'cancelando');
  socket.receber({ version: 1, type: 'chat.response.failed', requestId: pedido.requestId,
    generationId: 'geracao-2', errorCode: 'GERACAO_CANCELADA' });
  assert.equal(fixture.estado().mensagens.at(-1).erro, 'Resposta cancelada.');
  fixture.cliente.fechar();
});

test('interrompe a resposta ao desconectar e não reenvia a pergunta após reconectar', async () => {
  const fixture = preparar();
  const primeiro = await conectar(fixture);
  fixture.cliente.enviar('Quanto devo produzir?');
  const pedido = primeiro.enviados[0];
  primeiro.receber({ version: 1, type: 'chat.message.accepted', requestId: pedido.requestId,
    generationId: 'geracao-3', inReplyTo: pedido.messageId });
  primeiro.receber({ version: 1, type: 'chat.response.delta', requestId: pedido.requestId,
    generationId: 'geracao-3', sequence: 1, payload: { text: 'Posso ajudar' } });
  primeiro.close(1006);

  assert.equal(fixture.estado().situacao, 'reconectando');
  assert.equal(fixture.estado().mensagens.at(-1).estado, 'interrompida');
  const reconectar = fixture.agendamentos.find((item) => !item.cancelado);
  assert.ok(reconectar);
  reconectar.funcao();
  await Promise.resolve();
  await Promise.resolve();
  fixture.sockets[1].abrir();
  assert.equal(fixture.sockets[1].enviados.some((item) => item.type === 'chat.message.send'), false);
  assert.match(fixture.estado().aviso, /histórico não fica salvo/);
  fixture.cliente.fechar();
});

test('mostra indisponibilidade do provedor e mantém fechado o envio até uma nova tentativa', async () => {
  const fixture = preparar();
  const socket = await conectar(fixture);
  fixture.cliente.enviar('Oi');
  const pedido = socket.enviados[0];
  socket.receber({ version: 1, type: 'connection.error', requestId: pedido.requestId,
    errorCode: 'IA_INDISPONIVEL' });

  assert.equal(fixture.estado().situacao, 'indisponivel');
  assert.equal(fixture.estado().mensagens[0].estado, 'falhou');
  assert.equal(fixture.cliente.enviar('Outra pergunta'), false);
  assert.match(fixture.estado().erroConexao, /indisponível/);
  fixture.cliente.fechar();
});

test('preserva a mensagem do usuário quando o socket fecha antes do envio', async () => {
  const fixture = preparar();
  const socket = await conectar(fixture);
  socket.abrir();
  socket.readyState = 3;
  assert.equal(fixture.cliente.enviar('Meu rascunho continua no campo'), false);
  assert.equal(fixture.estado().mensagens.length, 0);
  assert.match(fixture.estado().aviso, /ficou no campo/);
  fixture.cliente.fechar();
});
