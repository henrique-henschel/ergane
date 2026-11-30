import assert from 'node:assert/strict';
import test from 'node:test';
import {
  consultarVendasNoPeriodo, dataDoNegocio, faturamentoPorSemana, mesDoRelatorio, resumirItensEVendas,
} from '../src/services/relatorios.js';

test('calcula mês e semanas pela data do negócio, preservando o corte no dia atual', () => {
  const hoje = dataDoNegocio('America/Sao_Paulo', new Date('2026-12-01T01:15:00Z'));
  assert.equal(hoje, '2026-11-30');
  const mes = mesDoRelatorio(hoje, 0);
  const vendas = [
    { dataOcorrencia: '2026-11-30', valor: '12.75' },
    { dataOcorrencia: '2026-11-29', valor: '8.25' },
    { dataOcorrencia: '2026-11-23', valor: '10.01' },
  ];
  const [atual, anterior] = faturamentoPorSemana(vendas, mes);
  assert.deepEqual(atual.dias, [{ dia: '2026-11-30', valor: 1275 }]);
  assert.equal(anterior.de, '2026-11-23');
  assert.equal(anterior.ate, '2026-11-29');
  assert.equal(anterior.valor, 1826);
  assert.equal(anterior.quantidade, 2);
});

test('busca todas as páginas com os mesmos filtros e evita contar uma venda duas vezes', async () => {
  const consultas = [];
  const vendas = await consultarVendasNoPeriodo(async (caminho) => {
    const parametros = new URL(caminho, 'https://ergane.test').searchParams;
    consultas.push(Object.fromEntries(parametros));
    return {
      totalPaginas: 2, cobertura: { completa: null },
      registros: parametros.get('pagina') === '0' ? [{ id: 'a' }] : [{ id: 'a' }, { id: 'b' }],
    };
  }, { situacao: 'VALIDA', de: '2026-11-01', ate: '2026-11-30', formaPagamentoInformada: 'PIX' });
  assert.deepEqual(vendas.registros.map(({ id }) => id), ['a', 'b']);
  assert.deepEqual(consultas.map(({ pagina }) => pagina), ['0', '1']);
  assert.ok(consultas.every(({ situacao, de, formaPagamentoInformada }) =>
    situacao === 'VALIDA' && de === '2026-11-01' && formaPagamentoInformada === 'PIX'));
});

test('separa cobertura de custo e formas de pagamento ausentes dos totais conhecidos', () => {
  const resumo = resumirItensEVendas([
    { formaPagamentoInformada: 'PIX', itens: [
      { produtoId: 'p', nome: 'Café', quantidade: 1.25, precoUnitario: '8.00', custoUnitario: '3.00' },
      { produtoId: 'p', nome: 'Café', quantidade: 0.75, precoUnitario: '8.00', custoUnitario: null },
    ] },
    { itens: [] },
  ]);
  assert.equal(resumo.itens, 2);
  assert.equal(resumo.itensComCusto, 1);
  assert.equal(resumo.diferenca, 625);
  assert.deepEqual(resumo.produtos, [{ nome: 'Café', quantidade: 2000 }]);
  assert.deepEqual([...resumo.pagamentos], [['PIX', 1], ['NAO_INFORMADA', 1]]);
});
