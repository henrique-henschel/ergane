import assert from 'node:assert/strict';
import test from 'node:test';
import { criarSessao } from '../src/auth/sessao.js';

const agora = Date.parse('2026-12-01T12:00:00Z');
const credenciais = {
  usuarioId: 'usuario-1',
  sessaoId: 'sessao-1',
  accessToken: 'acesso-ficticio',
  refreshToken: 'refresh-rotacionado',
  accessTokenExpiraEm: '2026-12-01T12:15:00Z',
  refreshTokenExpiraEm: '2026-12-08T12:00:00Z',
  limiteAbsolutoEm: '2026-12-31T12:00:00Z',
};
const contaAutorizada = { contaId: 'conta-1', nome: 'Loja Teste', papel: 'PROPRIETARIO' };

function prepararSessao({ modoInicial = 'senha', apiExtra = {}, ler, cacheOffline, verificarBiometria = async () => true } = {}) {
  let modo = modoInicial;
  let registro = {
    refreshToken: 'refresh-original',
    refreshTokenExpiraEm: credenciais.refreshTokenExpiraEm,
    limiteAbsolutoEm: credenciais.limiteAbsolutoEm,
    senhaConfirmadaEm: agora,
  };
  const renovacoes = [];
  const api = {
    entrar: async () => credenciais,
    renovar: async (refreshToken) => {
      renovacoes.push(refreshToken);
      return credenciais;
    },
    listarContas: async () => [contaAutorizada],
    contaAtual: async () => ({ contaId: contaAutorizada.contaId }),
    revogar: async () => ({}),
    ...apiExtra,
  };
  const armazenamento = {
    modo: async () => modo,
    ler: async (tipo) => ler ? ler(tipo, registro) : registro,
    gravar: async (novoModo, novoRegistro) => {
      modo = novoModo;
      registro = novoRegistro;
    },
    limpar: async () => {
      modo = null;
      registro = null;
    },
  };

  return {
    sessao: criarSessao({ api, armazenamento, verificarBiometria, agora: () => agora,
      lerSessaoOffline: async () => cacheOffline ?? null }),
    armazenamento,
    renovacoes,
  };
}

test('restaura a última conta confirmada e persiste o refresh rotacionado', async () => {
  const { sessao, armazenamento, renovacoes } = prepararSessao();

  await sessao.iniciar();

  assert.deepEqual(renovacoes, ['refresh-original']);
  assert.equal(sessao.obterEstado().estado, 'autorizado');
  assert.equal(sessao.obterEstado().conta.contaId, contaAutorizada.contaId);
  assert.equal((await armazenamento.ler()).refreshToken, credenciais.refreshToken);
});

test('abre o WebSocket usando a credencial atual sem expor o token pelo estado da sessão', async () => {
  let argumentos;
  const { sessao } = prepararSessao({
    apiExtra: {
      abrirWebSocket: (...valores) => {
        argumentos = valores;
        return { pronto: true };
      },
    },
  });
  await sessao.iniciar();

  const socket = await sessao.conectarWebSocket('/ws/inteligencia', 'ergane.ai.v1', contaAutorizada.contaId);

  assert.deepEqual(socket, { pronto: true });
  assert.deepEqual(argumentos, ['acesso-ficticio', '/ws/inteligencia', 'ergane.ai.v1']);
  assert.equal(Object.hasOwn(sessao.obterEstado(), 'accessToken'), false);
  assert.equal(Object.hasOwn(sessao.obterEstado(), 'token'), false);
});

test('não abre WebSocket quando não existe conta ativa autorizada', async () => {
  const { sessao } = prepararSessao({
    apiExtra: { abrirWebSocket: () => { throw new Error('Não deveria abrir'); } },
  });

  await assert.rejects(sessao.conectarWebSocket('/ws/inteligencia', 'ergane.ai.v1', contaAutorizada.contaId), {
    status: 401,
  });
});

test('acesso revogado na conta abre a seleção sem descartar a sessão', async () => {
  const { sessao, armazenamento } = prepararSessao({
    apiExtra: { contaAtual: async () => ({ contaId: null }) },
  });

  await sessao.iniciar();

  assert.equal(sessao.obterEstado().estado, 'escolher');
  assert.equal(sessao.obterEstado().conta, null);
  assert.equal((await armazenamento.ler()).refreshToken, credenciais.refreshToken);
});

test('sessão revogada exige novo login e remove o registro local', async () => {
  const { sessao, armazenamento } = prepararSessao({
    apiExtra: {
      renovar: async () => { throw Object.assign(new Error('Sessão inválida'), { status: 401 }); },
    },
  });

  await sessao.iniciar();

  assert.equal(sessao.obterEstado().estado, 'visitante');
  assert.equal(await armazenamento.modo(), null);
});

test('rede indisponível preserva o refresh e a retentativa restaura a sessão', async () => {
  let conectado = false;
  const { sessao, armazenamento } = prepararSessao({
    apiExtra: {
      renovar: async () => {
        if (!conectado) throw new Error('Sem conexão');
        return credenciais;
      },
    },
  });

  await sessao.iniciar();
  assert.equal(sessao.obterEstado().estado, 'indisponivel');
  assert.equal((await armazenamento.ler()).refreshToken, 'refresh-original');

  conectado = true;
  await sessao.atualizar();
  assert.equal(sessao.obterEstado().estado, 'autorizado');
  assert.equal((await armazenamento.ler()).refreshToken, credenciais.refreshToken);
});

test('sessão anteriormente autorizada acessa apenas a conta em cache por até sete dias sem rede', async () => {
  const { sessao } = prepararSessao({
    apiExtra: { renovar: async () => { throw new Error('Sem conexão'); } },
    cacheOffline: { conta: contaAutorizada, validadaEm: agora - 60_000 },
  });

  await sessao.iniciar();

  assert.equal(sessao.obterEstado().estado, 'autorizado');
  assert.equal(sessao.obterEstado().offline, true);
  assert.equal(sessao.obterEstado().conta.contaId, contaAutorizada.contaId);
});

test('biometria cancelada mantém a sessão bloqueada sem tentar renová-la', async () => {
  let leituras = 0;
  const { sessao, renovacoes } = prepararSessao({
    modoInicial: 'biometria',
    ler: async () => {
      leituras += 1;
      throw new Error('Cancelado no dispositivo');
    },
  });

  await sessao.iniciar();
  assert.equal(sessao.obterEstado().estado, 'bloqueado');
  assert.equal(leituras, 0);

  await assert.rejects(sessao.desbloquear(), /Biometria não confirmada/);
  assert.equal(sessao.obterEstado().estado, 'bloqueado');
  assert.equal(leituras, 1);
  assert.deepEqual(renovacoes, []);

  await sessao.usarSenha();
  assert.equal(sessao.obterEstado().estado, 'visitante');
});

test('desbloqueio confirma a seleção com o servidor e o retorno ao app volta a bloquear', async () => {
  const { sessao, renovacoes } = prepararSessao({ modoInicial: 'biometria' });

  await sessao.iniciar();
  await sessao.desbloquear();
  assert.deepEqual(renovacoes, ['refresh-original']);
  assert.equal(sessao.obterEstado().estado, 'autorizado');

  await sessao.voltarAoApp();
  assert.equal(sessao.obterEstado().estado, 'bloqueado');
  assert.equal(sessao.obterEstado().conta, null);
});

test('desativar biometria exige leitura protegida e preserva o acesso quando confirmada', async () => {
  const leituras = [];
  let cancelar = false;
  const { sessao, armazenamento, renovacoes } = prepararSessao({
    modoInicial: 'biometria',
    ler: async (tipo, registro) => {
      leituras.push(tipo);
      if (cancelar) throw new Error('Cancelado no dispositivo');
      return registro;
    },
  });
  await sessao.iniciar();
  await sessao.desbloquear();
  assert.equal(sessao.obterEstado().biometriaAtiva, true);

  cancelar = true;
  await assert.rejects(sessao.desativarBiometria(), /não foi possível confirmar/i);
  assert.equal(await armazenamento.modo(), 'biometria');
  assert.equal(sessao.obterEstado().biometriaAtiva, true);
  assert.equal(sessao.obterEstado().estado, 'autorizado');

  cancelar = false;
  await sessao.desativarBiometria();
  assert.deepEqual(leituras, ['biometria', 'biometria', 'biometria']);
  assert.deepEqual(renovacoes, ['refresh-original']);
  assert.equal(await armazenamento.modo(), 'senha');
  assert.equal((await armazenamento.ler('senha')).refreshToken, credenciais.refreshToken);
  assert.equal(sessao.obterEstado().biometriaAtiva, false);
  assert.equal(sessao.obterEstado().conta.contaId, contaAutorizada.contaId);
});

test('toques simultâneos para restaurar sessão compartilham uma renovação', async () => {
  const { sessao, renovacoes } = prepararSessao();

  await Promise.all([sessao.iniciar(), sessao.iniciar(), sessao.atualizar()]);

  assert.deepEqual(renovacoes, ['refresh-original']);
  assert.equal(sessao.obterEstado().estado, 'autorizado');
});

test('logout durante restauração bloqueia a UI, remove as credenciais e revoga no servidor', async () => {
  const renovacaoIniciada = Promise.withResolvers();
  const respostaRenovacao = Promise.withResolvers();
  const revogadas = [];
  const { sessao, armazenamento } = prepararSessao({
    apiExtra: {
      renovar: async () => {
        renovacaoIniciada.resolve();
        return respostaRenovacao.promise;
      },
      revogar: async (token) => revogadas.push(token),
    },
  });

  const restauracao = sessao.iniciar();
  await renovacaoIniciada.promise;
  const logout = sessao.sair();
  assert.equal(sessao.obterEstado().estado, 'visitante');

  respostaRenovacao.resolve(credenciais);
  await Promise.all([restauracao, logout]);
  assert.equal(sessao.obterEstado().estado, 'visitante');
  assert.equal(await armazenamento.modo(), null);
  assert.deepEqual(revogadas, [credenciais.accessToken]);
});

test('logout sem rede encerra a sessão local mesmo quando o servidor não responde', async () => {
  const { sessao, armazenamento } = prepararSessao({
    apiExtra: { revogar: async () => { throw new Error('Sem conexão'); } },
  });

  await sessao.iniciar();
  await assert.rejects(sessao.sair());

  assert.equal(sessao.obterEstado().estado, 'visitante');
  assert.equal(await armazenamento.modo(), null);
});

test('biometria indisponível oferece retorno ao login sem consultar o servidor', async () => {
  const { sessao, renovacoes } = prepararSessao({
    modoInicial: 'biometria',
    verificarBiometria: async () => false,
  });

  await sessao.iniciar();
  await assert.rejects(sessao.desbloquear(), /Entre com e-mail e senha/);
  assert.equal(sessao.obterEstado().estado, 'bloqueado');
  assert.deepEqual(renovacoes, []);

  await sessao.usarSenha();
  assert.equal(sessao.obterEstado().estado, 'visitante');
});

test('cadastro autentica e seleciona a nova conta usando respostas do servidor', async () => {
  const dados = { nome: 'Pessoa Teste', email: 'teste@example.com', senha: 'senha-ficticia', nomeConta: 'Loja Teste' };
  const chamadas = [];
  let contaId = null;
  const { sessao } = prepararSessao({
    modoInicial: null,
    apiExtra: {
      cadastrar: async (cadastro) => {
        chamadas.push(['cadastrar', cadastro]);
        return { usuarioId: credenciais.usuarioId, conta: contaAutorizada };
      },
      entrar: async ({ email, senha }) => {
        chamadas.push(['entrar', { email, senha }]);
        return credenciais;
      },
      contaAtual: async () => ({ contaId }),
      selecionar: async (token, id) => {
        chamadas.push(['selecionar', token, id]);
        contaId = id;
        return { contaId };
      },
    },
  });

  await sessao.iniciar();
  await sessao.cadastrar(dados);

  assert.deepEqual(chamadas, [
    ['cadastrar', dados],
    ['entrar', { email: dados.email, senha: dados.senha }],
    ['selecionar', credenciais.accessToken, contaAutorizada.contaId],
  ]);
  assert.equal(sessao.obterEstado().estado, 'autorizado');
  assert.deepEqual(sessao.obterEstado().conta, contaAutorizada);
});

test('retorno ao app oculta a área protegida até confirmar acesso e abre a seleção se o vínculo foi revogado', async () => {
  const respostaAoVoltar = Promise.withResolvers();
  let acessoConfirmado = true;
  const { sessao } = prepararSessao({
    apiExtra: {
      contaAtual: async () => acessoConfirmado
        ? { contaId: contaAutorizada.contaId }
        : respostaAoVoltar.promise,
    },
  });

  await sessao.iniciar();
  assert.equal(sessao.obterEstado().estado, 'autorizado');

  acessoConfirmado = false;
  const revalidacao = sessao.voltarAoApp();
  assert.equal(sessao.obterEstado().revalidando, true);

  respostaAoVoltar.resolve({ contaId: null });
  await revalidacao;
  assert.equal(sessao.obterEstado().estado, 'escolher');
  assert.equal(sessao.obterEstado().revalidando, false);
});

test('requisita recursos do negócio com o token da sessão e renova após 401', async () => {
  const tokens = [];
  let renovacoes = 0;
  const { sessao } = prepararSessao({
    apiExtra: {
      renovar: async () => ({ ...credenciais, accessToken: `acesso-${++renovacoes}` }),
      requisitar: async (token, caminho, opcoes) => {
        tokens.push(token);
        if (token === 'acesso-1') throw Object.assign(new Error('Token expirado'), { status: 401 });
        return { caminho, opcoes };
      },
    },
  });
  await sessao.iniciar();

  const opcoes = { metodo: 'POST', corpo: { nome: 'Pastel' }, cabecalhos: { 'Idempotency-Key': 'chave-1' } };
  const resposta = await sessao.requisitar('/api/produtos', opcoes);

  assert.deepEqual(resposta, { caminho: '/api/produtos', opcoes });
  assert.deepEqual(tokens, ['acesso-1', 'acesso-2']);
  assert.equal(sessao.obterEstado().estado, 'autorizado');
});

test('refresh recusado durante uma requisição encerra a sessão local', async () => {
  let revogada = false;
  const { sessao, armazenamento } = prepararSessao({
    apiExtra: {
      renovar: async () => {
        if (revogada) throw Object.assign(new Error('Sessão inválida'), { status: 401 });
        return credenciais;
      },
      requisitar: async () => { throw Object.assign(new Error('Token inválido'), { status: 401 }); },
    },
  });
  await sessao.iniciar();
  revogada = true;

  await assert.rejects(sessao.requisitar('/api/categorias'), { status: 401 });
  assert.equal(sessao.obterEstado().estado, 'visitante');
  assert.equal(await armazenamento.modo(), null);
});

test('senha de confirmação incorreta não renova nem encerra a sessão válida', async () => {
  const chamadas = [];
  const { sessao, armazenamento, renovacoes } = prepararSessao({
    apiExtra: {
      requisitar: async (token, caminho) => {
        chamadas.push({ token, caminho });
        if (caminho.endsWith('/revogar')) {
          throw Object.assign(new Error('Senha de confirmação incorreta.'), {
            status: 401, codigo: 'SENHA_CONFIRMACAO_INVALIDA',
          });
        }
        return [];
      },
    },
  });
  await sessao.iniciar();

  await assert.rejects(sessao.requisitar('/api/sessoes/outra/revogar', {
    metodo: 'POST', corpo: { senha: 'incorreta' },
  }), { status: 401, codigo: 'SENHA_CONFIRMACAO_INVALIDA' });
  assert.equal(sessao.obterEstado().estado, 'autorizado');
  assert.equal((await armazenamento.ler()).refreshToken, credenciais.refreshToken);
  assert.deepEqual(await sessao.requisitar('/api/sessoes'), []);
  assert.deepEqual(renovacoes, ['refresh-original']);
  assert.deepEqual(chamadas, [
    { token: credenciais.accessToken, caminho: '/api/sessoes/outra/revogar' },
    { token: credenciais.accessToken, caminho: '/api/sessoes' },
  ]);
});

test('sem negócio selecionado a requisição é recusada sem chamar a API', async () => {
  let chamadas = 0;
  const { sessao } = prepararSessao({
    apiExtra: {
      contaAtual: async () => ({ contaId: null }),
      listarContas: async () => [contaAutorizada, { ...contaAutorizada, contaId: 'conta-2' }],
      requisitar: async () => { chamadas += 1; },
    },
  });
  await sessao.iniciar();

  assert.equal(sessao.obterEstado().estado, 'escolher');
  await assert.rejects(sessao.requisitar('/api/categorias'), { status: 401 });
  assert.equal(chamadas, 0);
});

test('requisições do negócio rodam em paralelo em vez de esperar uma pela outra', async () => {
  const respostas = [Promise.withResolvers(), Promise.withResolvers()];
  const iniciadas = [];
  const { sessao } = prepararSessao({
    apiExtra: {
      requisitar: async (token, caminho) => {
        iniciadas.push(caminho);
        return respostas[iniciadas.length - 1].promise;
      },
    },
  });
  await sessao.iniciar();

  const primeira = sessao.requisitar('/api/produtos');
  const segunda = sessao.requisitar('/api/categorias');
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.deepEqual(iniciadas, ['/api/produtos', '/api/categorias']);
  respostas[1].resolve('categorias');
  respostas[0].resolve('produtos');
  assert.deepEqual(await Promise.all([primeira, segunda]), ['produtos', 'categorias']);
});

test('401 simultâneos compartilham uma única renovação do refresh token', async () => {
  let renovacoes = 0;
  const { sessao } = prepararSessao({
    apiExtra: {
      renovar: async () => ({ ...credenciais, accessToken: `acesso-${++renovacoes}` }),
      requisitar: async (token) => {
        if (token === 'acesso-1') throw Object.assign(new Error('Token expirado'), { status: 401 });
        return token;
      },
    },
  });
  await sessao.iniciar();

  const tokens = await Promise.all([
    sessao.requisitar('/api/produtos'), sessao.requisitar('/api/categorias'), sessao.requisitar('/api/vendas'),
  ]);

  assert.deepEqual(tokens, ['acesso-2', 'acesso-2', 'acesso-2']);
  assert.equal(renovacoes, 2);
});

test('troca de negócio espera as requisições já em andamento', async () => {
  const resposta = Promise.withResolvers();
  const ordem = [];
  const { sessao } = prepararSessao({
    apiExtra: {
      requisitar: async () => {
        ordem.push('requisicao:inicio');
        await resposta.promise;
        ordem.push('requisicao:fim');
      },
      selecionar: async () => { ordem.push('selecionar'); },
    },
  });
  await sessao.iniciar();

  const requisicao = sessao.requisitar('/api/produtos');
  await new Promise((resolve) => setTimeout(resolve, 0));
  const troca = sessao.selecionar(contaAutorizada.contaId);
  await new Promise((resolve) => setTimeout(resolve, 0));
  resposta.resolve();
  await Promise.all([requisicao, troca]);

  assert.deepEqual(ordem, ['requisicao:inicio', 'requisicao:fim', 'selecionar']);
});

test('requisição com sinal já cancelado não chama a API', async () => {
  let chamadas = 0;
  const { sessao } = prepararSessao({ apiExtra: { requisitar: async () => { chamadas += 1; } } });
  await sessao.iniciar();
  const controle = new AbortController();
  controle.abort();

  await assert.rejects(sessao.requisitar('/api/produtos', { sinal: controle.signal }), { cancelada: true });
  assert.equal(chamadas, 0);
  assert.equal(sessao.obterEstado().estado, 'autorizado');
});
