import assert from 'node:assert/strict';
import test from 'node:test';
import { criarApiAjustes } from '../src/services/ajustes.js';
import { criarPreferenciasAjustes } from '../src/services/preferenciasAjustes.js';

test('usa os contratos reais de ajustes e vincula operações ao negócio ativo', async () => {
  const chamadas = [];
  const api = criarApiAjustes(async (caminho, opcoes) => chamadas.push([caminho, opcoes]), 'conta-1');

  await api.perfil();
  await api.salvarPerfil('Pessoa Teste');
  const thiago = { personalidade: 'PROFESSOR', detalhadas: true, tecnica: false, exemplos: true, humor: false };
  await api.thiago();
  await api.salvarThiago(thiago);
  await api.conta();
  await api.salvarConta('Loja Teste');
  await api.equipe();
  await api.removerAcesso('vinculo-1', 'senha-teste');
  await api.dispositivos();
  await api.removerSessao('sessao-1', 'senha-teste');

  const escopo = { contaEsperada: 'conta-1' };
  assert.deepEqual(chamadas, [
    ['/api/perfil', escopo],
    ['/api/perfil', { ...escopo, metodo: 'PUT', corpo: { nome: 'Pessoa Teste' } }],
    ['/api/perfil/thiago', escopo],
    ['/api/perfil/thiago', { ...escopo, metodo: 'PUT', corpo: thiago }],
    ['/api/contas/conta-1', escopo],
    ['/api/contas/conta-1', { ...escopo, metodo: 'PUT', corpo: { nome: 'Loja Teste' } }],
    ['/api/contas/conta-1/acessos', escopo],
    ['/api/contas/conta-1/acessos/vinculo-1/revogar', {
      ...escopo, metodo: 'POST', corpo: { senha: 'senha-teste' },
    }],
    ['/api/sessoes', escopo],
    ['/api/sessoes/sessao-1/revogar', { ...escopo, metodo: 'POST', corpo: { senha: 'senha-teste' } }],
  ]);
});

test('rehidrata aparência do dispositivo e preferências de vendas por negócio', async () => {
  const registros = new Map();
  const armazenamento = {
    ler: async (chave) => registros.get(chave),
    gravar: async (chave, valor) => registros.set(chave, valor),
  };
  const ajustes = criarPreferenciasAjustes(armazenamento);
  const padaria = { somVenda: true, pagamentoPadrao: 'PIX' };
  const mercearia = { somVenda: false, pagamentoPadrao: 'DINHEIRO' };
  await ajustes.salvarAparencia('escuro');
  await ajustes.salvarVendas('padaria', padaria);
  await ajustes.salvarVendas('mercearia', mercearia);

  const aposReabrir = criarPreferenciasAjustes(armazenamento);
  assert.equal(await aposReabrir.lerAparencia(), 'escuro');
  assert.deepEqual(await aposReabrir.lerVendas('padaria'), padaria);
  assert.deepEqual(await aposReabrir.lerVendas('mercearia'), mercearia);
  assert.deepEqual(await aposReabrir.lerVendas('outra-conta'), { somVenda: false, pagamentoPadrao: null });

  await assert.rejects(aposReabrir.salvarAparencia('desconhecida'));
  await assert.rejects(aposReabrir.salvarVendas('padaria', { ...padaria, pagamentoPadrao: 'BOLETO' }));
  assert.equal(await aposReabrir.lerAparencia(), 'escuro');
  assert.deepEqual(await aposReabrir.lerVendas('padaria'), padaria);
});
