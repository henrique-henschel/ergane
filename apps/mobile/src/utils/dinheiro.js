// Valores monetários no formulário: o texto digitado é a fonte; nenhum cálculo é feito no cliente.

/** Máscara de centavos ("450" → "4,50"); sem dígitos → "" (mesma lógica de TrocoScreen). */
export function formatarEntradaDinheiro(valor) {
  const numeros = String(valor).replace(/\D/g, '');

  if (!numeros) {
    return '';
  }

  return (Number(numeros) / 100).toFixed(2).replace('.', ',');
}

/** "4,50" → 4.5 para a API; campo vazio → null (ausente é diferente de zero, RT04). */
export function paraDecimalApi(texto) {
  if (texto === null || texto === undefined || String(texto).trim() === '') {
    return null;
  }

  const numero = Number(String(texto).replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(numero) ? numero : null;
}

export function formatarPreco(valor) {
  return `R$ ${Number(valor).toFixed(2).replace('.', ',')}`;
}

/** Decimais da API chegam como número ou texto com ponto. O cálculo usa inteiros. */
export function paraCentavos(valor) {
  if (typeof valor !== 'number' && typeof valor !== 'string') return null;
  const partes = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(valor));
  if (!partes) return null;
  const centavos = Number(partes[1]) * 100 + Number((partes[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(centavos) ? centavos : null;
}

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarCentavos(centavos) {
  return moeda.format(centavos / 100);
}
