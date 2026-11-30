export const APARENCIAS = ['sistema', 'claro', 'escuro'];
export const PAGAMENTOS_PADRAO = [
  { id: 'nenhum', valor: null, rotulo: 'Sem padrão' },
  { id: 'pix', valor: 'PIX', rotulo: 'Pix' },
  { id: 'dinheiro', valor: 'DINHEIRO', rotulo: 'Dinheiro' },
  { id: 'cartao', valor: 'CARTAO', rotulo: 'Cartão' },
];

export function criarPreferenciasAjustes(armazenamento) {
  const tema = 'ergane.ajustes.aparencia';
  const vendas = (contaId) => `ergane.ajustes.vendas.${contaId}`;

  return {
    async lerAparencia() {
      const valor = await armazenamento.ler(tema);
      return APARENCIAS.includes(valor) ? valor : 'sistema';
    },
    async salvarAparencia(valor) {
      if (!APARENCIAS.includes(valor)) throw new Error('Escolha uma aparência válida.');
      await armazenamento.gravar(tema, valor);
    },
    async lerVendas(contaId) {
      const registro = JSON.parse(await armazenamento.ler(vendas(contaId)) ?? '{}');
      return {
        somVenda: registro?.somVenda === true,
        pagamentoPadrao: PAGAMENTOS_PADRAO.find(({ valor }) => valor === registro?.pagamentoPadrao)?.valor ?? null,
      };
    },
    async salvarVendas(contaId, preferencias) {
      if (typeof preferencias.somVenda !== 'boolean'
        || !PAGAMENTOS_PADRAO.some(({ valor }) => valor === preferencias.pagamentoPadrao)) {
        throw new Error('Confira as preferências de vendas.');
      }
      await armazenamento.gravar(vendas(contaId), JSON.stringify(preferencias));
    },
  };
}
