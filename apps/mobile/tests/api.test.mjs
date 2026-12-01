import assert from 'node:assert/strict';
import test from 'node:test';
import { criarApi } from '../src/auth/api.js';

test('envia os métodos, caminhos e credenciais previstos pelo contrato UC01', async () => {
  const chamadas = [];
  const api = criarApi({
    url: 'https://ergane.example/',
    requisitar: async (url, opcoes) => {
      chamadas.push([
        new URL(url).pathname,
        opcoes.method ?? 'GET',
        new Headers(opcoes.headers).get('Authorization'),
        opcoes.body ? JSON.parse(opcoes.body) : null,
      ]);
      return Response.json({ contaId: 'conta-1' });
    },
  });

  const credenciais = { email: 'teste@example.com', senha: 'senha-ficticia' };
  const cadastro = { ...credenciais, nome: 'Pessoa Teste', nomeConta: 'Loja Teste' };
  await api.cadastrar(cadastro);
  await api.entrar(credenciais);
  await api.renovar('refresh-ficticio');
  await api.listarContas('acesso-ficticio');
  await api.contaAtual('acesso-ficticio');
  assert.deepEqual(await api.selecionar('acesso-ficticio', 'conta-1'), { contaId: 'conta-1' });
  await api.revogar('acesso-ficticio');

  assert.deepEqual(chamadas, [
    ['/api/cadastros', 'POST', null, cadastro],
    ['/api/sessoes', 'POST', null, credenciais],
    ['/api/sessoes/renovacoes', 'POST', null, { refreshToken: 'refresh-ficticio' }],
    ['/api/contas', 'GET', 'Bearer acesso-ficticio', null],
    ['/api/sessoes/atual/conta', 'GET', 'Bearer acesso-ficticio', null],
    ['/api/sessoes/atual/conta', 'PUT', 'Bearer acesso-ficticio', { contaId: 'conta-1' }],
    ['/api/sessoes/atual/revogar', 'POST', 'Bearer acesso-ficticio', null],
  ]);
});

test('abre WebSocket WSS autenticado pelo subprotocolo sem colocar o JWT na URL', () => {
  let requisicao;
  class WebSocketFalso {
    constructor(url, protocolos) {
      requisicao = { url, protocolos };
    }
  }
  const api = criarApi({ url: 'https://api-staging.ergane.app.br/', WebSocketConstructor: WebSocketFalso });

  api.abrirWebSocket('cabecalho.payload.assinatura', '/ws/inteligencia', 'ergane.ai.v1');

  assert.equal(requisicao.url, 'wss://api-staging.ergane.app.br/ws/inteligencia');
  assert.deepEqual(requisicao.protocolos, ['ergane.ai.v1', 'bearer.cabecalho.payload.assinatura']);
  assert.equal(requisicao.url.includes('cabecalho'), false);
});

test('recusa caminho ou protocolo fora do contrato do assistente', () => {
  const api = criarApi({ url: 'https://api-staging.ergane.app.br', WebSocketConstructor: class {} });
  assert.throws(() => api.abrirWebSocket('cabecalho.payload.assinatura', '/ws/outro', 'ergane.ai.v1'));
  assert.throws(() => api.abrirWebSocket('cabecalho.payload.assinatura', '/ws/inteligencia', 'outro'));
});

test('requisição genérica envia token, corpo e cabeçalhos extras sem sobrescrever a autorização', async () => {
  let enviada;
  const api = criarApi({
    url: 'https://ergane.example',
    requisitar: async (url, opcoes) => {
      enviada = { caminho: new URL(url).pathname, opcoes };
      return Response.json({ id: 'produto-1' }, { status: 201 });
    },
  });

  const resposta = await api.requisitar('acesso-ficticio', '/api/produtos', {
    metodo: 'POST',
    corpo: { nome: 'Pastel', precoVenda: 8 },
    cabecalhos: { 'Idempotency-Key': 'chave-1', Authorization: 'Bearer outro' },
  });

  const cabecalhos = new Headers(enviada.opcoes.headers);
  assert.deepEqual(resposta, { id: 'produto-1' });
  assert.equal(enviada.caminho, '/api/produtos');
  assert.equal(enviada.opcoes.method, 'POST');
  assert.equal(cabecalhos.get('Authorization'), 'Bearer acesso-ficticio');
  assert.equal(cabecalhos.get('Idempotency-Key'), 'chave-1');
  assert.deepEqual(JSON.parse(enviada.opcoes.body), { nome: 'Pastel', precoVenda: 8 });
});

test('preserva o status e os campos de validação de ProblemDetail', async () => {
  const campos = { email: 'Informe um email válido.' };
  const api = criarApi({
    url: 'https://ergane.example',
    requisitar: async () => Response.json({ status: 400, campos }, { status: 400 }),
  });

  await assert.rejects(api.cadastrar({}), { status: 400, campos });
});

test('preserva o código de senha de confirmação que distingue o erro de sessão inválida', async () => {
  const codigo = 'SENHA_CONFIRMACAO_INVALIDA';
  const api = criarApi({
    url: 'https://ergane.example',
    requisitar: async () => Response.json({ status: 401, codigo }, { status: 401 }),
  });

  await assert.rejects(api.requisitar('acesso-ficticio', '/api/sessoes/outra/revogar', {
    metodo: 'POST', corpo: { senha: 'incorreta' },
  }), { status: 401, codigo });
});

test('lê o tempo de espera retornado com o bloqueio temporário de login', async () => {
  const api = criarApi({
    url: 'https://ergane.example',
    requisitar: async () => Response.json({ status: 429 }, {
      status: 429,
      headers: { 'Retry-After': '30' },
    }),
  });

  await assert.rejects(api.entrar({}), { status: 429, tentarApos: 30 });
});

test('mensagem de conexão orienta a retentativa sem expor o erro bruto', async () => {
  const api = criarApi({
    url: 'https://ergane.example',
    requisitar: async () => { throw new Error('dados internos do transporte'); },
  });

  await assert.rejects(api.listarContas('acesso-ficticio'), {
    message: 'Não foi possível conectar. Verifique sua internet e tente de novo.',
  });
});

test('cancelamento externo interrompe a chamada e é identificado como cancelado', async () => {
  const controle = new AbortController();
  const api = criarApi({
    url: 'https://ergane.example',
    requisitar: (url, opcoes) => new Promise((resolve, reject) => {
      opcoes.signal.addEventListener('abort', () => reject(new DOMException('Abortado', 'AbortError')));
    }),
  });

  const chamada = api.requisitar('acesso', '/api/produtos', { sinal: controle.signal });
  controle.abort();

  await assert.rejects(chamada, { cancelada: true });
});
