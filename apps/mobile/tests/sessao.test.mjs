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

function prepararSessao({ modoInicial = 'senha', apiExtra = {}, ler, verificarBiometria = async () => true } = {}) {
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
    ler: ler ?? (async () => registro),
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
    sessao: criarSessao({ api, armazenamento, verificarBiometria, agora: () => agora }),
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
