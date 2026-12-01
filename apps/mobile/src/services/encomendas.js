const rota = '/api/encomendas';

export function listarEncomendas(requisitar) {
  return requisitar(rota);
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
