import assert from 'node:assert/strict';
import test from 'node:test';
import { consultarAlertas } from '../src/services/alertas.js';

test('consulta a página de alertas pela sessão do negócio e preserva a justificativa', async () => {
  const dados = { registros: [{ id: 'alerta', motivo: 'Saldo mínimo', referenciaId: 'produto' }], temMais: false };
  const resposta = await consultarAlertas(async (url) => {
    assert.equal(url, '/api/alertas?pagina=1');
    return dados;
  }, 1);
  assert.deepEqual(resposta, dados);
});

test('distingue falha de rede e resposta inválida de uma lista vazia', async () => {
  await assert.rejects(consultarAlertas(async () => { throw new Error('Sem conexão'); }, 0), /Sem conexão/);
  await assert.rejects(consultarAlertas(async () => ({}), 0), /Resposta de alertas inválida/);
  assert.deepEqual(await consultarAlertas(async () => ({ registros: [], temMais: false }), 0),
    { registros: [], temMais: false });
});
