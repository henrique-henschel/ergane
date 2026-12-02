import { formatarCentavos, paraCentavos } from '../utils/dinheiro.js';

const diaRotulo = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const mesRotulo = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function dataDoNegocio(fuso, agora = new Date()) {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: fuso || 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(agora);
  const obter = (tipo) => partes.find((parte) => parte.type === tipo).value;
  return `${obter('year')}-${obter('month')}-${obter('day')}`;
}

export function somarDias(iso, dias) {
  const data = new Date(`${iso}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export function mesDoRelatorio(hoje, deslocamento) {
  const [ano, mes] = hoje.split('-').map(Number);
  const inicio = new Date(Date.UTC(ano, mes - 1 + deslocamento, 1));
  const fim = new Date(Date.UTC(ano, mes + deslocamento, 0));
  return {
    de: inicio.toISOString().slice(0, 10),
    ate: deslocamento === 0 ? hoje : fim.toISOString().slice(0, 10),
    rotulo: mesRotulo.format(inicio),
  };
}

export const rotuloDia = (iso) => diaRotulo.format(new Date(`${iso}T00:00:00Z`)).replace('.', '');
export const totalVendas = (vendas) => vendas.reduce((total, venda) => total + (paraCentavos(venda.valor) ?? 0), 0);

export async function consultarVendasNoPeriodo(requisitar, {
  de, ate, situacao, origem, produtoId, formaPagamentoInformada, incluirItens = false, signal,
} = {}) {
  const parametros = new URLSearchParams({ tamanho: '100' });
  if (de) parametros.set('de', de);
  if (ate) parametros.set('ate', ate);
  if (situacao) parametros.set('situacao', situacao);
  if (origem) parametros.set('origem', origem);
  if (produtoId) parametros.set('produtoId', produtoId);
  if (formaPagamentoInformada) parametros.set('formaPagamentoInformada', formaPagamentoInformada);
  if (incluirItens) parametros.set('incluirItens', 'true');
  const registros = new Map();
  let cobertura = null;
  for (let pagina = 0; !signal?.aborted; pagina += 1) {
    parametros.set('pagina', String(pagina));
    const resposta = await requisitar('/api/vendas?' + parametros, { sinal: signal });
    if (!Array.isArray(resposta?.registros) || !Number.isSafeInteger(resposta.totalPaginas)) {
      throw new Error('O histórico não chegou completo. Tente de novo.');
    }
    for (const venda of resposta.registros) registros.set(venda.id, venda);
    cobertura = resposta.cobertura;
    if (pagina + 1 >= resposta.totalPaginas) break;
  }
  return { registros: [...registros.values()], cobertura };
}

export async function detalharVendas(requisitar, registros, signal) {
  const detalhes = [];
  for (let indice = 0; indice < registros.length && !signal?.aborted; indice += 6) {
    const lote = registros.slice(indice, indice + 6);
    detalhes.push(...await Promise.all(lote.map(({ id }) => requisitar('/api/vendas/' + encodeURIComponent(id), { sinal: signal }))));
  }
  return detalhes;
}

export function faturamentoPorSemana(registros, { de, ate }) {
  const dias = new Map();
  for (const venda of registros) {
    const grupo = dias.get(venda.dataOcorrencia) ?? [];
    grupo.push(venda);
    dias.set(venda.dataOcorrencia, grupo);
  }
  const semanas = [];
  for (let dia = de; dia <= ate; dia = somarDias(dia, 1)) {
    const segunda = new Date(`${dia}T00:00:00Z`).getUTCDay() === 1;
    if (dia === de || segunda) semanas.push({ de: dia, ate: dia, dias: [], valor: 0, quantidade: 0 });
    const semana = semanas.at(-1);
    const vendas = dias.get(dia) ?? [];
    const valor = totalVendas(vendas);
    semana.ate = dia;
    semana.valor += valor;
    semana.quantidade += vendas.length;
    semana.dias.push({ dia, valor });
  }
  return semanas.reverse();
}

export function textoMoeda(valor) {
  return valor == null ? 'Não informado' : formatarCentavos(valor);
}

export function resumirItensEVendas(vendas) {
  let itens = 0;
  let itensComCusto = 0;
  let diferenca = 0;
  const produtos = new Map();
  const pagamentos = new Map();
  for (const venda of vendas) {
    const forma = venda.formaPagamentoInformada ?? 'NAO_INFORMADA';
    pagamentos.set(forma, (pagamentos.get(forma) ?? 0) + 1);
    for (const item of venda.itens ?? []) {
      const quantidadeMilesimos = Math.round(Number(item.quantidade) * 1000);
      if (!Number.isSafeInteger(quantidadeMilesimos) || quantidadeMilesimos <= 0) continue;
      const chave = item.produtoId ?? item.nome;
      const anterior = produtos.get(chave);
      const nome = [item.nome, item.diferenciador].filter(Boolean).join(' · ');
      produtos.set(chave, { nome, quantidade: (anterior?.quantidade ?? 0) + quantidadeMilesimos });
      itens += 1;
      const preco = paraCentavos(item.precoUnitario);
      const custo = paraCentavos(item.custoUnitario);
      if (preco == null || custo == null) continue;
      itensComCusto += 1;
      diferenca += Math.round(preco * quantidadeMilesimos / 1000) - Math.round(custo * quantidadeMilesimos / 1000);
    }
  }
  return {
    itens, itensComCusto, diferenca, pagamentos,
    produtos: [...produtos.values()].sort((primeiro, segundo) => segundo.quantidade - primeiro.quantidade).slice(0, 5),
  };
}
