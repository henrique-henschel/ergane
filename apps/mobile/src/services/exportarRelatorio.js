import { File, Paths } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { Platform } from 'react-native';

function escaparHtml(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (letra) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[letra]
  ));
}

function escaparCsv(valor) {
  const texto = String(valor ?? '');
  const seguranca = /^[\s]*[=+@-]|^[\t\r\n]/.test(texto) ? "'" : '';
  return `"${seguranca}${texto.replace(/"/g, '""')}"`;
}

function htmlDoRelatorio(titulo, periodo, colunas, registros) {
  const cabecalho = colunas.map((texto) => `<th scope="col">${escaparHtml(texto)}</th>`).join('');
  const linhas = registros.map((linha) => `<tr>${linha.map((texto) => `<td>${escaparHtml(texto)}</td>`).join('')}</tr>`).join('');
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>${escaparHtml(titulo)}</title>
    <style>
      body{font:14px system-ui;color:#101115;margin:32px}
      table{width:100%;border-collapse:collapse;text-align:left}
      td,th{border-bottom:1px solid #ECEEEA;padding:8px;overflow-wrap:anywhere}
      th{background:#F2F3F0}
      tr{break-inside:avoid}
    </style>
    <h1>${escaparHtml(titulo)}</h1><p>${escaparHtml(periodo)}</p>
    <p>Dados disponíveis no histórico consultado · ${registros.length} registros</p>
    <table><thead><tr>${cabecalho}</tr></thead><tbody>${linhas}</tbody></table></html>`;
}

function baixarCsv(csv, nome) {
  const arquivo = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function imprimirNaWeb(html, janela) {
  janela.document.open();
  janela.document.write(html);
  janela.document.close();
  janela.focus();
  janela.print();
}

export async function salvarRelatorio({ titulo, periodo, colunas, registros, formato, janela }) {
  if (formato === 'pdf') {
    const html = htmlDoRelatorio(titulo, periodo, colunas, registros);
    if (Platform.OS === 'web') {
      imprimirNaWeb(html, janela);
      return;
    }
    if (!await isAvailableAsync()) throw new Error('O compartilhamento de arquivos está indisponível neste aparelho.');
    const { uri } = await printToFileAsync({ html });
    await shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    return;
  }

  const csv = '\ufeff' + [colunas, ...registros].map((linha) => linha.map(escaparCsv).join(';')).join('\r\n');
  const nome = 'ergane-relatorio-' + new Date().getTime() + '.csv';
  if (Platform.OS === 'web') {
    baixarCsv(csv, nome);
    return;
  }
  if (!await isAvailableAsync()) throw new Error('O compartilhamento de arquivos está indisponível neste aparelho.');
  const arquivo = new File(Paths.cache, nome);
  arquivo.create();
  arquivo.write(csv);
  try {
    await shareAsync(arquivo.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' });
  } finally {
    arquivo.delete();
  }
}
