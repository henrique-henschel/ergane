export const PRAZO_OFFLINE_MS = 7 * 24 * 60 * 60 * 1000;

export function sessaoOfflineValida(cache, agora = Date.now()) {
  return Boolean(cache?.conta?.contaId && Number.isFinite(cache.validadaEm)
    && agora >= cache.validadaEm && agora - cache.validadaEm <= PRAZO_OFFLINE_MS);
}

export function podeEnfileirarVenda(erro) {
  return erro?.status >= 500
    || (!erro?.status && typeof erro?.message === 'string'
      && (erro.message.startsWith('Não foi possível conectar.')
        || erro.message.startsWith('O serviço está indisponível.')));
}

export function saldoProjetado(saldoBase, movimentos = []) {
  if (saldoBase == null) return null;
  return movimentos.reduce((total, movimento) => total + Number(movimento.delta), Number(saldoBase));
}

