import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

const nomeBanco = 'ergane-offline.db';
const chaveSecureStore = 'ergane.offline.sqlite-key.v1';
let bancoPronto;
let filaBanco = Promise.resolve();

async function abrir() {
  if (Platform.OS === 'web') throw new Error('O cache SQLite offline está disponível no aplicativo móvel.');
  if (!bancoPronto) bancoPronto = (async () => {
    const SQLite = await import('expo-sqlite');
    const db = await SQLite.openDatabaseAsync(nomeBanco);
    try {
      const cipher = await db.getFirstAsync('PRAGMA cipher_version');
      if (!cipher?.cipher_version) {
        throw new Error('O armazenamento offline criptografado exige uma versão do app com SQLCipher.');
      }
      const opcoesChave = {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      };
      const chaveGuardada = await SecureStore.getItemAsync(chaveSecureStore, opcoesChave);
      const chave = chaveGuardada ?? Array.from(Crypto.getRandomBytes(32),
        (byte) => byte.toString(16).padStart(2, '0')).join('');
      if (!/^[a-f0-9]{64}$/.test(chave)) throw new Error('A chave do armazenamento offline é inválida.');
      await db.execAsync(`PRAGMA key = '${chave}'`);
      // Força a leitura com a chave antes de guardar uma nova ou escrever no banco.
      const { user_version: versao } = await db.getFirstAsync('PRAGMA user_version');
      if (versao > 2) throw new Error('Atualize o app para acessar o armazenamento offline.');
      if (chaveGuardada === null) await SecureStore.setItemAsync(chaveSecureStore, chave, opcoesChave);
      await db.execAsync('PRAGMA journal_mode = WAL');
      await migrarBanco(db, versao);
      return db;
    } catch (erro) {
      await db.closeAsync().catch(() => {});
      throw erro;
    }
  })().catch((erro) => { bancoPronto = null; throw erro; });
  return bancoPronto;
}

async function migrarBanco(db, versao) {
  if (versao === 2) return;
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS sessao_offline (
        conta_id TEXT PRIMARY KEY NOT NULL, dados TEXT NOT NULL, validada_em INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS produtos_cache (
        conta_id TEXT NOT NULL, produto_id TEXT NOT NULL, dados TEXT NOT NULL,
        atualizado_em INTEGER NOT NULL, PRIMARY KEY (conta_id, produto_id)
      );
      CREATE TABLE IF NOT EXISTS categorias_cache (
        conta_id TEXT NOT NULL, categoria_id TEXT NOT NULL, dados TEXT NOT NULL,
        PRIMARY KEY (conta_id, categoria_id)
      );
      CREATE TABLE IF NOT EXISTS operacoes_offline (
        id TEXT PRIMARY KEY NOT NULL, conta_id TEXT NOT NULL, tipo TEXT NOT NULL,
        payload TEXT NOT NULL, estado TEXT NOT NULL DEFAULT 'PENDENTE', tentativas INTEGER NOT NULL DEFAULT 0,
        erro TEXT, criada_em INTEGER NOT NULL, atualizada_em INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_operacoes_conta_estado ON operacoes_offline(conta_id, estado, criada_em);
    `);
    // Uma execução antiga pode ter adicionado a coluna antes de registrar a versão.
    const colunas = await db.getAllAsync('PRAGMA table_info(operacoes_offline)');
    if (!colunas.some(({ name }) => name === 'server_id')) {
      await db.execAsync('ALTER TABLE operacoes_offline ADD COLUMN server_id TEXT');
    }
    await db.execAsync('PRAGMA user_version = 2');
  });
}

function usarBanco(acao) {
  // Todas as consultas passam pela fila. A transação usa a mesma conexão que recebeu a chave.
  const resultado = filaBanco.then(async () => acao(await abrir()));
  filaBanco = resultado.catch(() => {});
  return resultado;
}

function gravarEmTransacao(acao) {
  return usarBanco((db) => db.withTransactionAsync(() => acao(db)));
}

export async function guardarSessaoOffline(conta) {
  if (!conta?.contaId) return;
  await usarBanco((db) => db.runAsync('INSERT OR REPLACE INTO sessao_offline (conta_id, dados, validada_em) VALUES (?, ?, ?)',
    conta.contaId, JSON.stringify(conta), Date.now()));
}

export async function lerSessaoOffline(contaId) {
  const row = await usarBanco((db) => contaId
    ? db.getFirstAsync('SELECT dados, validada_em FROM sessao_offline WHERE conta_id = ?', contaId)
    : db.getFirstAsync('SELECT dados, validada_em FROM sessao_offline ORDER BY validada_em DESC LIMIT 1'));
  return row ? { conta: JSON.parse(row.dados), validadaEm: row.validada_em } : null;
}

export async function guardarCatalogo(contaId, produtos, categorias = []) {
  if (!contaId) return;
  await gravarEmTransacao(async (db) => {
    for (const produto of produtos) {
      await db.runAsync('INSERT OR REPLACE INTO produtos_cache (conta_id, produto_id, dados, atualizado_em) VALUES (?, ?, ?, ?)',
        contaId, produto.id, JSON.stringify(produto), Date.now());
    }
    for (const categoria of categorias) {
      await db.runAsync('INSERT OR REPLACE INTO categorias_cache (conta_id, categoria_id, dados) VALUES (?, ?, ?)',
        contaId, categoria.id, JSON.stringify(categoria));
    }
  });
}

export async function listarCatalogoLocal(contaId) {
  const rows = await usarBanco((db) => db.getAllAsync('SELECT dados FROM produtos_cache WHERE conta_id = ? ORDER BY produto_id', contaId));
  return rows.map(({ dados }) => JSON.parse(dados));
}

export async function listarCategoriasLocal(contaId) {
  const rows = await usarBanco((db) => db.getAllAsync('SELECT dados FROM categorias_cache WHERE conta_id = ? ORDER BY categoria_id', contaId));
  return rows.map(({ dados }) => JSON.parse(dados));
}

async function inserirOperacao(db, { id, contaId, tipo, payload, agora }) {
  const existente = await db.getFirstAsync('SELECT conta_id, tipo, payload FROM operacoes_offline WHERE id = ?', id);
  if (existente) {
    const original = JSON.parse(existente.payload);
    if (existente.conta_id !== contaId || existente.tipo !== tipo
      || JSON.stringify(original.corpo ?? original) !== JSON.stringify(payload.corpo ?? payload)) {
      throw new Error('O identificador já pertence a outra operação local.');
    }
    return false;
  }
  await db.runAsync('INSERT INTO operacoes_offline (id, conta_id, tipo, payload, estado, criada_em, atualizada_em) VALUES (?, ?, ?, ?, ?, ?, ?)',
    id, contaId, tipo, JSON.stringify(payload), 'PENDENTE', agora, agora);
  return true;
}

export async function salvarVendaOffline({ id, contaId, payload }) {
  const { itens } = payload.corpo;
  const agora = Date.now();
  await gravarEmTransacao(async (txn) => {
    if (!await inserirOperacao(txn, { id, contaId, tipo: 'VENDA', payload, agora })) return;
    for (const item of itens) {
      const row = await txn.getFirstAsync('SELECT dados FROM produtos_cache WHERE conta_id = ? AND produto_id = ?', contaId, item.produtoId);
      if (!row) continue;
      const produto = JSON.parse(row.dados);
      const saldo = produto.quantidade?.saldo;
      if (saldo != null) produto.quantidade.saldo = String(Number(saldo) - Number(item.quantidade));
      await txn.runAsync('UPDATE produtos_cache SET dados = ?, atualizado_em = ? WHERE conta_id = ? AND produto_id = ?',
        JSON.stringify(produto), agora, contaId, item.produtoId);
    }
  });
}

export async function salvarMovimentoEstoqueOffline({ id, contaId, produtoId, delta, produto }) {
  const agora = Date.now();
  const payload = { produtoId, delta: String(delta) };
  await gravarEmTransacao(async (txn) => {
    if (!await inserirOperacao(txn, { id, contaId, tipo: 'MOVIMENTO_ESTOQUE', payload, agora })) return;
    const row = await txn.getFirstAsync('SELECT dados FROM produtos_cache WHERE conta_id = ? AND produto_id = ?', contaId, produtoId);
    const cache = row ? JSON.parse(row.dados) : produto;
    if (!cache?.quantidade || cache.quantidade.saldo == null) {
      throw new Error('O saldo local não é conhecido. Sincronize o estoque antes de movimentá-lo.');
    }
    const saldoBase = Number(cache.quantidade.saldo);
    cache.quantidade.saldo = String(saldoBase + Number(delta));
    await txn.runAsync('INSERT OR REPLACE INTO produtos_cache (conta_id, produto_id, dados, atualizado_em) VALUES (?, ?, ?, ?)',
      contaId, produtoId, JSON.stringify(cache), agora);
  });
}

export async function listarOperacoes(contaId, estados = ['PENDENTE', 'SINCRONIZANDO', 'ERRO', 'CONFLITO']) {
  const placeholders = estados.map(() => '?').join(',');
  const rows = await usarBanco((db) => db.getAllAsync(`SELECT * FROM operacoes_offline WHERE conta_id = ? AND estado IN (${placeholders}) ORDER BY criada_em, rowid`, contaId, ...estados));
  return rows.map((row) => ({ ...row, payload: JSON.parse(row.payload) }));
}

export async function atualizarOperacao(id, estado, erro = null) {
  await usarBanco((db) => db.runAsync("UPDATE operacoes_offline SET estado = ?, tentativas = tentativas + CASE WHEN ? IN ('ERRO', 'CONFLITO') THEN 1 ELSE 0 END, erro = ?, atualizada_em = ? WHERE id = ?",
    estado, estado, erro, Date.now(), id));
}

export async function concluirOperacao(id, serverId = null) {
  await usarBanco((db) => db.runAsync('UPDATE operacoes_offline SET estado = ?, server_id = ?, erro = NULL, atualizada_em = ? WHERE id = ?',
    'SINCRONIZADA', serverId, Date.now(), id));
}

