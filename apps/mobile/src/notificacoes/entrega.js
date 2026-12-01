import { canais, notificacoes } from './catalogo.js';

export function criarEntregaNotificacoes({ disponivel, prepararCanal, consultarPermissao, solicitarPermissao, agendar }) {
  const emAndamento = new Map();
  let pedidoPermissao;

  async function obterPermissao(solicitar) {
    const permissao = await consultarPermissao();
    if (permissao.granted || !solicitar || !permissao.canAskAgain) return permissao;
    pedidoPermissao ??= Promise.resolve().then(solicitarPermissao).finally(() => { pedidoPermissao = null; });
    return pedidoPermissao;
  }

  async function publicar(tipo, eventoId, { solicitar = false } = {}) {
    const modelo = Object.hasOwn(notificacoes, tipo) && notificacoes[tipo];
    if (!modelo || typeof eventoId !== 'string' || !eventoId.trim()) return 'invalida';
    if (!disponivel) return 'indisponivel';

    const identificador = `${tipo}:${eventoId}`;
    if (emAndamento.has(identificador)) return emAndamento.get(identificador);
    const operacao = (async () => {
      const podeEntregar = await prepararCanal(modelo.canal);
      if (!podeEntregar) return 'bloqueada';
      const permissao = await obterPermissao(solicitar);
      if (!permissao.granted) return 'bloqueada';
      await agendar({
        identifier: identificador,
        content: {
          title: modelo.titulo, body: modelo.corpo, sound: modelo.canal.teste ? 'default' : false,
          ...(modelo.canal.teste && { data: { testeDesenvolvedor: true } }),
        },
        trigger: { channelId: modelo.canal.id },
      });
      return 'publicada';
    })().catch(() => 'falhou');
    emAndamento.set(identificador, operacao);
    try {
      return await operacao;
    } finally {
      emAndamento.delete(identificador);
    }
  }

  return {
    async habilitarNotificacoes() {
      if (!disponivel) return 'indisponivel';
      try {
        const canaisAtivos = await Promise.all(Object.values(canais).map(prepararCanal));
        return canaisAtivos.some(Boolean) && (await obterPermissao(true)).granted ? 'habilitada' : 'bloqueada';
      } catch {
        return 'falhou';
      }
    },
    publicarAviso: (id) => publicar('aviso', id, { solicitar: true }),
    publicarTeste: (id) => publicar('teste', id, { solicitar: true }),
    notificarVendaOfflineSincronizada: ({ operacaoId, vendaId } = {}) => (
      typeof vendaId === 'string' && vendaId.trim()
        ? publicar('vendaOfflineSincronizada', operacaoId) : Promise.resolve('invalida')
    ),
  };
}
