import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const chave = 'ab'.repeat(32);
const produto = { id: 'produto-1', quantidade: { saldo: '10' } };
const venda = {
  id: 'venda-1',
  contaId: 'negocio-a',
  payload: {
    corpo: { itens: [{ produtoId: produto.id, quantidade: 2 }] },
    cabecalhos: { 'Idempotency-Key': 'venda-1' },
    dadosLocais: { totalRegistrado: '10.00' },
  },
};

let numeroBanco = 0;

function prepararBanco(t, { suportaCipher = true } = {}) {
  const diretorio = mkdtempSync(join(tmpdir(), 'ergane-banco-offline-'));
  const arquivo = join(diretorio, 'offline.db');
  const contexto = `__erganeBancoOffline${++numeroBanco}`;
  let conexao;
  let chaveSalva = null;
  t.after(() => {
    conexao?.close();
    delete globalThis[contexto];
    rmSync(diretorio, { recursive: true, force: true });
  });

  // SQLite real em disco. O adaptador simula apenas as APIs nativas e a exigência da chave por conexão.
  globalThis[contexto] = async () => {
    conexao = new DatabaseSync(arquivo);
    let desbloqueada = false;
    function consultar(acao) {
      assert.equal(desbloqueada, true, 'A conexão precisa receber a chave antes de acessar os dados');
      return acao();
    }
    return {
      async getFirstAsync(sql, ...parametros) {
        if (sql === 'PRAGMA cipher_version') return suportaCipher ? { cipher_version: 'teste' } : null;
        return consultar(() => conexao.prepare(sql).get(...parametros));
      },
      async getAllAsync(sql, ...parametros) {
        return consultar(() => conexao.prepare(sql).all(...parametros));
      },
      async runAsync(sql, ...parametros) {
        return consultar(() => conexao.prepare(sql).run(...parametros));
      },
      async execAsync(sql) {
        if (sql === `PRAGMA key = '${chave}'`) desbloqueada = true;
        else consultar(() => conexao.exec(sql));
      },
      async withTransactionAsync(acao) {
        consultar(() => conexao.exec('BEGIN'));
        try {
          await acao();
          conexao.exec('COMMIT');
        } catch (erro) {
          conexao.exec('ROLLBACK');
          throw erro;
        }
      },
      async closeAsync() {
        conexao.close();
        conexao = null;
      },
    };
  };
  globalThis[contexto].lerChave = () => chaveSalva;
  globalThis[contexto].gravarChave = (valor) => { chaveSalva = valor; };

  let abertura = 0;
  return {
    async abrir() {
      conexao?.close();
      conexao = null;
      const api = `globalThis.${contexto}`;
      const modulos = {
        'expo-sqlite': `export const openDatabaseAsync = ${api};`,
        'expo-crypto': 'export const getRandomBytes = (size) => new Uint8Array(size).fill(171);',
        'expo-secure-store': `export const WHEN_UNLOCKED_THIS_DEVICE_ONLY = 1;
          export const getItemAsync = ${api}.lerChave;
          export const setItemAsync = (_, valor) => ${api}.gravarChave(valor);`,
        'react-native': 'export const Platform = { OS: "android" };',
      };
      // O import de expo-sqlite em banco.js é adiado até a primeira operação.
      const hook = registerHooks({
        resolve(nome, dados, resolver) {
          if (dados.parentURL?.includes(`banco.js?${contexto}-`) && Object.hasOwn(modulos, nome)) {
            return { shortCircuit: true, url: `data:text/javascript,${encodeURIComponent(modulos[nome])}` };
          }
          return resolver(nome, dados);
        },
      });
      t.after(() => hook.deregister());
      return import(`../src/offline/banco.js?${contexto}-${++abertura}`);
    },
    executarSql: (sql) => conexao.exec(sql),
    lerChave: () => chaveSalva,
  };
}

test('recupera catálogo e fila após reabrir e aplica cada operação uma vez por chave', async (t) => {
  const banco = prepararBanco(t);
  const local = await banco.abrir();
  const movimento = { id: 'mov-1', contaId: venda.contaId, produtoId: produto.id, delta: 3 };
  await local.guardarCatalogo(venda.contaId, [produto]);
  await local.guardarCatalogo('negocio-b', [produto]);
  await Promise.all([
    local.salvarVendaOffline(venda),
    local.salvarVendaOffline(venda),
    local.salvarMovimentoEstoqueOffline(movimento),
    local.salvarMovimentoEstoqueOffline(movimento),
  ]);
  await assert.rejects(local.salvarVendaOffline({ ...venda, contaId: 'negocio-b' }), /outra operação/);
  await assert.rejects(local.salvarMovimentoEstoqueOffline({ ...movimento, delta: 4 }), /outra operação/);

  const reaberto = await banco.abrir();
  const fila = await reaberto.listarOperacoes(venda.contaId);
  assert.deepEqual(fila.map(({ id }) => id), [venda.id, movimento.id]);
  assert.deepEqual(fila[0].payload, venda.payload);
  assert.equal((await reaberto.listarCatalogoLocal(venda.contaId))[0].quantidade.saldo, '11');
  assert.deepEqual(await reaberto.listarOperacoes('negocio-b'), []);
  assert.deepEqual(await reaberto.listarCatalogoLocal('negocio-b'), [produto]);
});

test('reverte fila e estoque quando uma gravação local falha e aceita nova tentativa', async (t) => {
  const banco = prepararBanco(t);
  const local = await banco.abrir();
  await local.guardarCatalogo(venda.contaId, [produto]);
  banco.executarSql(`CREATE TRIGGER falhar_estoque BEFORE UPDATE ON produtos_cache
    BEGIN SELECT RAISE(ABORT, 'falha de escrita'); END;`);
  const gravacao = local.salvarVendaOffline(venda);
  const leitura = local.listarOperacoes(venda.contaId);
  await assert.rejects(gravacao, /falha de escrita/);
  assert.deepEqual(await leitura, []);
  assert.deepEqual(await local.listarCatalogoLocal(venda.contaId), [produto]);
  banco.executarSql('DROP TRIGGER falhar_estoque');
  await local.salvarVendaOffline(venda);
  assert.equal((await local.listarOperacoes(venda.contaId)).length, 1);
});

test('retoma a migração interrompida depois da criação da coluna e preserva a operação', async (t) => {
  const banco = prepararBanco(t);
  const local = await banco.abrir();
  await local.guardarCatalogo(venda.contaId, [produto]);
  await local.salvarVendaOffline(venda);
  banco.executarSql('PRAGMA user_version = 0');

  const reaberto = await banco.abrir();
  assert.deepEqual((await reaberto.listarOperacoes(venda.contaId))[0].payload, venda.payload);
  await reaberto.concluirOperacao(venda.id, 'venda-servidor');
  assert.equal((await reaberto.listarOperacoes(venda.contaId, ['SINCRONIZADA']))[0].server_id, 'venda-servidor');
});

test('recusa armazenamento sem SQLCipher antes de provisionar a chave', async (t) => {
  const banco = prepararBanco(t, { suportaCipher: false });
  const local = await banco.abrir();
  await assert.rejects(local.guardarCatalogo(venda.contaId, [produto]), /SQLCipher/);
  assert.equal(banco.lerChave(), null);
});
