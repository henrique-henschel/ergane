import { paraCentavos } from '../utils/dinheiro.js';

function dataLocal(agora) {
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

const codigosDeCatalogo = new Set([
  'CATALOGO_ALTERADO',
  'PRODUTO_ARQUIVADO',
  'PRODUTO_INDISPONIVEL',
]);

export function exigeRevisarCatalogo(erro) {
  return codigosDeCatalogo.has(erro?.codigo);
}

export function criarRegistroVenda({ requisitar, novaChave, agora = () => new Date() }) {
  let tentativa = null;
  let enviando = false;

  return {
    temTentativaPendente: () => tentativa !== null,
    obterTentativa: () => tentativa ? structuredClone(tentativa) : null,
    limparTentativa: () => { tentativa = null; },

    async confirmar(itens, formaPagamentoInformada, localizacao) {
      if (enviando) return null;
      if (!tentativa) {
        if (!itens.length) throw new Error('Adicione um produto antes de confirmar.');
        tentativa = {
          metodo: 'POST',
          corpo: {
            ocorrencia: { data: dataLocal(agora()) },
            itens: itens.map(({ produtoId, quantidade, versaoProduto }) => ({
              produtoId, quantidade, versaoProduto,
            })),
            ...(formaPagamentoInformada ? { formaPagamentoInformada } : {}),
            ...(localizacao ? { localizacao: { ...localizacao } } : {}),
          },
          cabecalhos: { 'Idempotency-Key': novaChave() },
        };
      }

      enviando = true;
      try {
        const venda = await requisitar('/api/vendas', tentativa);
        if (typeof venda?.id !== 'string' || !venda.id.trim()
          || paraCentavos(venda.totalRegistrado) === null
          || venda.situacao !== 'VALIDA' || !Number.isSafeInteger(venda.versao)) {
          throw new Error('A confirmação da venda não chegou completa. Tente verificar o registro.');
        }
        tentativa = null;
        return venda;
      } catch (erro) {
        if (exigeRevisarCatalogo(erro) || erro.codigo === 'CHAVE_OPERACAO_CONFLITANTE'
          || erro.status === 400) {
          tentativa = null;
        }
        throw erro;
      } finally {
        enviando = false;
      }
    },
  };
}
