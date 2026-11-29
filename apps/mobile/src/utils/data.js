// Datas digitadas no formulário (DD/MM/AAAA) ↔ formato da API (AAAA-MM-DD).

/** Máscara: "12052027" → "12/05/2027". */
export function formatarEntradaData(texto) {
  const numeros = String(texto).replace(/\D/g, '').slice(0, 8);

  if (numeros.length <= 2) {
    return numeros;
  }
  if (numeros.length <= 4) {
    return `${numeros.slice(0, 2)}/${numeros.slice(2)}`;
  }
  return `${numeros.slice(0, 2)}/${numeros.slice(2, 4)}/${numeros.slice(4)}`;
}

/** "12/05/2027" → "2027-05-12"; vazio → null; data incompleta ou inexistente → undefined. */
export function paraDataApi(texto) {
  if (!texto || !String(texto).trim()) {
    return null;
  }

  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(texto).trim());
  if (!partes) {
    return undefined;
  }

  const [, dia, mes, ano] = partes.map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  const existe =
    data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;

  return existe ? `${partes[3]}-${partes[2]}-${partes[1]}` : undefined;
}

/** "2027-05-12" → "12/05/2027" (para exibição). */
export function formatarDataApi(dataIso) {
  if (!dataIso) {
    return null;
  }
  const [ano, mes, dia] = String(dataIso).split('-');
  return `${dia}/${mes}/${ano}`;
}
