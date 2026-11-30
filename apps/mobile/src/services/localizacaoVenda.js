const PRECISAO_MAXIMA_METROS = 1000;

export function criarPermissaoLocalizacao({ consultar, solicitar, jaSolicitada, registrarSolicitacao }) {
  let solicitada = false;
  let pendente;
  return async function obterPermissao(continua = () => true) {
    const permissao = await consultar();
    if (permissao.granted || permissao.status === 'denied' || !permissao.canAskAgain || !continua()) return permissao;
    if (pendente) return pendente;
    if (solicitada || await jaSolicitada() || !continua()) return permissao;
    if (pendente) return pendente;

    solicitada = true;
    pendente = (async () => {
      const [resposta] = await Promise.all([solicitar(), registrarSolicitacao()]);
      return resposta;
    })();
    try {
      return await pendente;
    } finally {
      pendente = null;
    }
  };
}

export async function capturarLocalizacao({
  temServico, solicitarPermissao, obterPosicao, continua = () => true, prazoMs = 12000,
}) {
  let temporizador;
  try {
    if (!await temServico()) return { estado: 'indisponivel' };
    if (!continua()) return { estado: 'cancelada' };
    if (!(await solicitarPermissao(continua)).granted) return { estado: 'recusada' };
    if (!continua()) return { estado: 'cancelada' };

    const posicao = await Promise.race([
      obterPosicao(),
      new Promise((resolve) => { temporizador = setTimeout(() => resolve(null), prazoMs); }),
    ]);
    if (posicao === null) return { estado: 'timeout' };

    const { coords, timestamp } = posicao ?? {};
    if (!Number.isFinite(coords?.latitude) || Math.abs(coords.latitude) > 90
      || !Number.isFinite(coords?.longitude) || Math.abs(coords.longitude) > 180
      || !Number.isFinite(timestamp) || !Number.isFinite(new Date(timestamp).getTime())) {
      return { estado: 'indisponivel' };
    }
    if (!Number.isFinite(coords.accuracy) || coords.accuracy <= 0 || coords.accuracy > PRECISAO_MAXIMA_METROS) {
      return { estado: 'imprecisa' };
    }
    return {
      estado: 'obtida',
      localizacao: {
        latitude: Number(coords.latitude.toFixed(5)),
        longitude: Number(coords.longitude.toFixed(5)),
        precisaoMetros: Math.max(0.1, Math.ceil(coords.accuracy * 10) / 10),
        capturadaEm: new Date(timestamp).toISOString(),
      },
    };
  } catch {
    return { estado: 'indisponivel' };
  } finally {
    clearTimeout(temporizador);
  }
}
