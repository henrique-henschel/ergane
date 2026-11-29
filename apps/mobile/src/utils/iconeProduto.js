// Sugere um ícone (MaterialCommunityIcons) a partir de uma palavra do nome do produto.
// Apenas visual: o ícone não é salvo na API.

const ICONE_PADRAO = 'package-variant';

// Ordem importa: termos mais específicos antes (ex.: "macarrao" antes de "maca", "cana" antes de "caldo").
const REGRAS = [
  { icone: 'food-croissant', termos: ['pastel', 'pasteis', 'croissant'] },
  { icone: 'food-drumstick', termos: ['coxinha', 'frango', 'asinha'] },
  { icone: 'pizza', termos: ['pizza', 'esfiha', 'esfirra'] },
  { icone: 'hamburger', termos: ['hamburguer', 'lanche', 'sanduiche', 'misto'] },
  { icone: 'food-hot-dog', termos: ['cachorro', 'hotdog'] },
  { icone: 'baguette', termos: ['baguete', 'pao', 'paes'] },
  { icone: 'cupcake', termos: ['cupcake', 'muffin'] },
  { icone: 'cake-variant', termos: ['bolo', 'torta'] },
  { icone: 'candy', termos: ['brigadeiro', 'beijinho', 'bombom', 'doce', 'bala', 'chocolate'] },
  { icone: 'cookie', termos: ['cookie', 'biscoito', 'bolacha'] },
  { icone: 'ice-cream', termos: ['sorvete', 'picole', 'acai'] },
  { icone: 'coffee', termos: ['cafe', 'capuccino', 'cappuccino'] },
  { icone: 'tea', termos: ['cha'] },
  { icone: 'cup', termos: ['suco', 'vitamina', 'cana', 'coco'] },
  { icone: 'bottle-soda', termos: ['refrigerante', 'refri'] },
  { icone: 'cup-water', termos: ['agua'] },
  { icone: 'beer', termos: ['cerveja', 'chopp'] },
  { icone: 'glass-cocktail', termos: ['drink', 'caipirinha'] },
  { icone: 'pasta', termos: ['macarrao', 'lasanha'] },
  { icone: 'pot-steam', termos: ['sopa', 'caldo'] },
  { icone: 'food-takeout-box', termos: ['marmita', 'quentinha'] },
  { icone: 'cheese', termos: ['queijo'] },
  { icone: 'egg', termos: ['ovo', 'ovos'] },
  { icone: 'fish', termos: ['peixe'] },
  { icone: 'food-apple', termos: ['fruta', 'maca'] },
  { icone: 'tshirt-crew', termos: ['camiseta', 'camisa', 'blusa'] },
  { icone: 'shoe-sneaker', termos: ['tenis', 'sapato'] },
];

function normalizar(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Termos curtos ("pao", "cha") só casam com a palavra inteira; os demais também com variações ("pasteis").
function corresponde(palavra, termo) {
  return termo.length < 4 ? palavra === termo : palavra.startsWith(termo);
}

/** Retorna { icone, palavra }; `palavra` é a palavra do nome que definiu o ícone, ou null. */
export function sugerirIcone(nome) {
  const palavras = String(nome || '').toLowerCase().split(/[^0-9a-zà-öø-ÿ]+/).filter(Boolean);
  const normalizadas = palavras.map(normalizar);

  for (const regra of REGRAS) {
    const indice = normalizadas.findIndex((palavra) =>
      regra.termos.some((termo) => corresponde(palavra, termo))
    );
    if (indice >= 0) {
      return { icone: regra.icone, palavra: palavras[indice] };
    }
  }

  return { icone: ICONE_PADRAO, palavra: null };
}
