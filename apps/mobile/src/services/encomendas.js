const rota = '/api/encomendas';

/**
 * UC15: todas as encomendas do negócio ativo, já na ordem da API (entrega prevista, mais recentes antes).
 * A API responde paginado ({ registros, totalPaginas, ... }); percorre as páginas e devolve só a lista.
 */
export async function listarEncomendas(requisitar, signal) {
  const registros = new Map();
  for (let pagina = 0; !signal?.aborted; pagina += 1) {
    const resposta = await requisitar(`${rota}?tamanho=100&pagina=${pagina}`, { sinal: signal });
    if (!Array.isArray(resposta?.registros) || !Number.isSafeInteger(resposta.totalPaginas)) {
      throw new Error('As encomendas não chegaram completas. Tente de novo.');
    }
    for (const encomenda of resposta.registros) registros.set(encomenda.id, encomenda);
    if (pagina + 1 >= resposta.totalPaginas) break;
  }
  return [...registros.values()];
}

export function buscarEncomenda(requisitar, id) {
  return requisitar(`${rota}/${encodeURIComponent(id)}`);
}

export function cadastrarEncomenda(requisitar, dados) {
  return requisitar(rota, { metodo: 'POST', corpo: dados });
}

export const etapasEncomenda = [
  ['ABERTA', 'Aberta'],
  ['EM_PREPARACAO', 'Em preparação'],
  ['PRONTA', 'Pronta'],
  ['ENTREGUE', 'Entregue'],
];

export function pendente(encomenda) {
  return encomenda.situacao !== 'ENTREGUE' && encomenda.situacao !== 'CANCELADA';
}
