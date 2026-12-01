import { formatarCentavos } from './dinheiro.js';

/**
 * Converte um valor monetário (número, texto pt-BR "9,50" ou texto "9.50") para centavos inteiros.
 * Retorna null quando o valor é vazio, negativo ou inválido.
 */
export function textoOuNumeroParaCentavos(valor) {
  if (valor === null || valor === undefined) return null;

  if (typeof valor === 'number') {
    if (!Number.isFinite(valor) || valor < 0) return null;
    const texto = valor.toFixed(2);
    const [inteiro, frac = '00'] = texto.split('.');
    return Number(inteiro) * 100 + Number(frac);
  }

  if (typeof valor === 'string') {
    const limpo = valor.trim().replace(/^R\$\s*/i, '');
    if (!limpo) return null;

    let normalizado = limpo;
    if (limpo.includes(',')) {
      normalizado = limpo.replace(/\./g, '').replace(',', '.');
    }

    const partes = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalizado);
    if (!partes) return null;

    const centavos = Number(partes[1]) * 100 + Number((partes[2] ?? '').padEnd(2, '0'));
    return Number.isSafeInteger(centavos) ? centavos : null;
  }

  return null;
}

/**
 * Calcula o troco a partir de valores já em centavos inteiros (UC10).
 * Cálculo puramente auxiliar: não gera venda nem recebimento (CA3).
 */
export function calcularTrocoCentavos(devidoCentavos, entregueCentavos) {
  if (
    !Number.isSafeInteger(devidoCentavos) ||
    !Number.isSafeInteger(entregueCentavos) ||
    devidoCentavos < 0 ||
    entregueCentavos < 0
  ) {
    return {
      status: 'invalido',
      diferencaCentavos: null,
      valorCentavos: null,
      mensagem: 'Informe valores válidos para calcular o troco.',
    };
  }

  const diferenca = entregueCentavos - devidoCentavos;

  if (diferenca > 0) {
    return {
      status: 'troco',
      diferencaCentavos: diferenca,
      valorCentavos: diferenca,
      mensagem: `Troco de ${formatarCentavos(diferenca)}`,
    };
  }

  if (diferenca === 0) {
    return {
      status: 'exato',
      diferencaCentavos: 0,
      valorCentavos: 0,
      mensagem: 'Valor exato, sem troco.',
    };
  }

  const falta = -diferenca;
  return {
    status: 'insuficiente',
    diferencaCentavos: diferenca,
    valorCentavos: falta,
    mensagem: `Falta ${formatarCentavos(falta)}`,
  };
}

/**
 * Contrato funcional UC10: CalcularTroco(devido, entregue) -> resultado.
 */
export function calcularTroco(devido, entregue) {
  const devidoCentavos = textoOuNumeroParaCentavos(devido);
  const entregueCentavos = textoOuNumeroParaCentavos(entregue);

  if (devidoCentavos === null || entregueCentavos === null) {
    return {
      status: 'invalido',
      diferencaCentavos: null,
      valorCentavos: null,
      mensagem: 'Informe valores válidos para calcular o troco.',
    };
  }

  return calcularTrocoCentavos(devidoCentavos, entregueCentavos);
}
