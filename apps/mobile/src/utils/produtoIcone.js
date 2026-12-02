// Representação genérica de um produto sem foto (design V4 · assets/produtoIcone.js).
// Ordem: 1) palavra do nome com ícone conhecido; 2) ícone da categoria; 3) iniciais em neutro.
// Apenas visual: nada aqui é salvo na API.
import { ICONES_PRODUTO } from '../screens/acesso/icones';

export const PALAVRAS = {
  pastel: 'pastel', pasteis: 'pastel', empanada: 'pastel', esfirra: 'pastel', esfiha: 'pastel',
  coxinha: 'coxinha', kibe: 'coxinha', quibe: 'coxinha', risole: 'coxinha', bolinha: 'coxinha',
  suco: 'suco', vitamina: 'suco', limonada: 'suco', agua: 'suco', caldo: 'suco', acai: 'suco',
  cafe: 'cafe', cha: 'cafe', cappuccino: 'cafe', capuccino: 'cafe', chocolate: 'cafe',
  refrigerante: 'lata', refri: 'lata', cerveja: 'lata', lata: 'lata', guarana: 'lata', energetico: 'lata',
  bolo: 'bolo', torta: 'bolo', fatia: 'bolo',
  pote: 'pote', mousse: 'pote', pudim: 'pote', marmita: 'pote',
  brigadeiro: 'brigadeiro', trufa: 'brigadeiro', bombom: 'brigadeiro', beijinho: 'brigadeiro', doce: 'brigadeiro',
  empada: 'talher', lanche: 'talher', prato: 'talher', almoco: 'talher', sanduiche: 'talher',
};

const ICONE_DA_CATEGORIA = { salgados: 'talher', bebidas: 'lata', doces: 'brigadeiro' };

export function normalizar(texto) {
  return String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function palavrasDe(texto) {
  return normalizar(texto).split(/[^a-z0-9]+/).filter(Boolean);
}

/** Chave da paleta (`tema.categoria`) a partir do nome livre da categoria do negócio. */
export function paletaDaCategoria(categoria) {
  const nome = normalizar(categoria);
  if (/salgad|lanche|comida|refei/.test(nome)) return 'salgados';
  if (/bebid|suco|drink/.test(nome)) return 'bebidas';
  if (/doce|sobremesa|confeit|bolo/.test(nome)) return 'doces';
  return 'outros';
}

export function iniciais(nome) {
  const partes = palavrasDe(nome);
  return ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase() || '?';
}

function iconePorPalavra(nome) {
  const originais = String(nome || '').split(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ]+/).filter(Boolean);
  for (const original of originais) {
    const palavra = normalizar(original);
    const icone = PALAVRAS[palavra] || PALAVRAS[palavra.replace(/s$/, '')];
    if (icone) return { icone, palavra: original.toLowerCase() };
  }
  return null;
}

/**
 * @param {string} nome nome do produto
 * @param {string|null} categoria nome da categoria do negócio
 * @param {object} tema tokens do tema ativo (precisa de `categoria`)
 * @returns {{ tipo: 'icone'|'iniciais', icone?: string, texto?: string, palavra?: string, fundo: string, tinta: string }}
 */
export function representacaoDoProduto(nome, categoria, tema, corCard = null) {
  const paleta = paletaDaCategoria(categoria);
  const porPalavra = iconePorPalavra(nome);
  // Sem categoria conhecida, a palavra define também a cor (pastel → salgados, suco → bebidas…)
  const paletaFinal = paleta !== 'outros' || !porPalavra ? paleta : paletaDoIcone(porPalavra.icone);
  const [fundo, tinta] = tema.categoria[corCard || paletaFinal] || tema.categoria[paletaFinal];
  if (porPalavra) return { tipo: 'icone', icone: porPalavra.icone, palavra: porPalavra.palavra, fundo, tinta };
  const icone = ICONE_DA_CATEGORIA[paleta];
  if (icone) return { tipo: 'icone', icone, fundo, tinta };
  return { tipo: 'iniciais', texto: iniciais(nome), fundo, tinta };
}

function paletaDoIcone(icone) {
  if (['pastel', 'coxinha', 'talher'].includes(icone)) return 'salgados';
  if (['suco', 'cafe', 'lata'].includes(icone)) return 'bebidas';
  if (['bolo', 'pote', 'brigadeiro'].includes(icone)) return 'doces';
  return 'outros';
}

/** Compatível com a API antiga: `{ icone, palavra }` (palavra = a que definiu o ícone, ou null). */
export function sugerirIcone(nome) {
  const achado = iconePorPalavra(nome);
  return achado ?? { icone: 'talher', palavra: null };
}

export const ICONES_DE_PRODUTO = Object.keys(ICONES_PRODUTO);
