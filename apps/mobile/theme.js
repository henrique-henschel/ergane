// Ergane V4 — tokens de design para React Native (Expo). Fonte da verdade: design V4 (Figma "Ergane V4").

// ---------------------------------------------------------------- Fonte
// No Android, fontWeight NÃO escolhe o peso de uma fonte customizada: use sempre a família do peso.
export const familias = {
  regular: 'PlusJakartaSans_500Medium', // o design não usa 400; texto "normal" é 500
  medio: 'PlusJakartaSans_500Medium',
  negrito: 'PlusJakartaSans_700Bold',
};

// Escala tipográfica (tamanho / altura de linha em px). Só dois pesos: 500 e 700.
export const tipo = {
  dinheiro:   { fontFamily: familias.negrito, fontSize: 40, lineHeight: 48, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  titulo:     { fontFamily: familias.negrito, fontSize: 32, lineHeight: 40, letterSpacing: -0.64 },
  secao:      { fontFamily: familias.negrito, fontSize: 20, lineHeight: 28 },
  corpoForte: { fontFamily: familias.negrito, fontSize: 15, lineHeight: 22 },
  corpo:      { fontFamily: familias.medio,   fontSize: 15, lineHeight: 22 },
  apoioForte: { fontFamily: familias.negrito, fontSize: 13, lineHeight: 18 },
  apoio:      { fontFamily: familias.medio,   fontSize: 13, lineHeight: 18 },
  selo:       { fontFamily: familias.negrito, fontSize: 12, lineHeight: 16 },
  nav:        { fontFamily: familias.medio,   fontSize: 11, lineHeight: 14 },
  navAtivo:   { fontFamily: familias.negrito, fontSize: 11, lineHeight: 14 },
};
// Números que mudam (valores, quantidades, horas) usam fontVariant: ['tabular-nums'].
export const numero = { fontVariant: ['tabular-nums'] };

// ---------------------------------------------------------------- Espaço e grade
// Grade de 4 colunas, margem 24, gutter 16, base 8. Largura de referência 390 (iPhone 13/14).
export const espaco = { x0_5: 2, x1: 4, x2: 8, x3: 12, x4: 16, x5: 20, x6: 24, x8: 32, x10: 40 };
export const grade = {
  margem: 24, gutter: 16, colunas: 4,
  coluna: (largura) => (largura - 24 * 2 - 16 * 3) / 4, // 390 → 73.5
  duasColunas: (largura) => (largura - 24 * 2 - 16) / 2, // 390 → 163 (card de produto)
  secaoTopo: 32,      // espaço antes de um título de seção
  secaoConteudo: 16,  // título de seção → conteúdo
  campoTopo: 24,      // entre campos de formulário
  rodapeComNav: 140,  // padding inferior do scroll quando a barra de navegação aparece
};

export const raio = { r12: 12, r14: 14, r20: 20, r24: 24, r26: 26, r28: 28, r32: 32, pilula: 999 };

// Medidas fixas dos componentes (px). Alvos de toque nunca abaixo de 44.
export const medida = {
  botao: 56, botaoMedio: 48, botaoIcone: 48, pilulaPequena: 48,
  chip: 44, campo: 52, campoMultilinha: 112, bordaFoco: 2, bordaSelecao: 2, linha: 64, cabecalho: 48,
  lead: 40, avatar: 40, avatarGrande: 48, selo: 24, seloPadding: 10,
  chipPadding: 18, botaoPadding: 20, pilulaPadding: 16,
  interruptor: { largura: 52, altura: 32, botao: 28, padding: 2, curso: 20 },
  nav: { altura: 64, item: 52, lateral: 24, icone: 20, padding: 6 },
  cardProduto: {
    padding: 8, raio: 28, midiaRaio: 20, iconeMidia: 56, marcaDagua: 104, botaoAdd: 44, botaoAddTopo: 103,
    nomeAltura: tipo.corpoForte.lineHeight * 2, seloAltura: 28, seloRaio: 14, marcaDaguaGiro: '-12deg', marcaDaguaRecuo: { direita: -16, base: -20 },
  },
  midiaLista: 48, midiaHero: 200, midiaPrevia: 96,
  stepper: { altura: 44, botao: 44, grande: 56 },
  sheet: { raio: 32, alca: { largura: 40, altura: 4 }, padding: 24, arrastarFechar: 96, velocidadeFechar: 800 },
  icone: { pequeno: 16, botao: 18, padrao: 20, grande: 24 },
  traco: { produto: 1.6, lista: 1.8, padrao: 2, cabecalho: 2.2, botao: 2.4, add: 2.6, stepper: 2.8 },
  ilustracao: { altura: 200, cartao: 96, central: 112, deslocamento: 62, giro: '10deg', raio: 24 },
  restrito: 96,
  alvoMinimo: 44,
};

// Opacidades de estado (toque, desabilitado, esgotado) e de ilustração.
export const opacidade = { pressionado: 0.76, desabilitado: 0.4, marcaDagua: 0.14, esgotado: 0.6, centavos: 0.32, esqueleto: 0.6 };

// ---------------------------------------------------------------- Cores
export const marca = {
  forest: '#073D30', lime: '#56D622', limeSuave: '#B9EE8C', roxo: '#9055C5', lavanda: '#C9B5F0', pessego: '#FFD9A8',
  lavandaTexto: '#311C4D', // texto sobre lavanda (card "Preço − custo"); igual nos dois temas
};
// Telas imersivas (Análises, Thiago): escuras nos dois temas.
export const imersiva = {
  botaoFundo: 'rgba(255,255,255,0.10)',
  borda: 'rgba(255,255,255,0.12)',
  realce: 'rgba(255,255,255,0.06)',
};
export const acesso = {
  marcaTexto: '#FFFFFF',
  marcaTextoSuave: 'rgba(255,255,255,0.72)',
  marcaContorno: 'rgba(255,255,255,0.32)',
  ilustracaoContaTexto: '#311C4D',
  ilustracaoProdutoFundo: '#FCE7C8',
  ilustracaoProdutoTexto: '#7A4200',
  ilustracaoAltura: 280,
  avatarGrande: 72,
  desbloquear: 112,
  iconeDesbloquear: 48,
};
// Lime puro (#56D622) só em elementos pequenos (interruptor ligado, ponto, traço). Nunca em botão grande nem fundo.

const claro = {
  nome: 'claro',
  fundo: '#F2F3F0', superficie: '#FFFFFF', elevada: '#ECEEEA', linha: '#ECEEEA',
  tinta: '#101115', tintaSuave: 'rgba(16,17,21,0.72)', tintaFraca: 'rgba(16,17,21,0.56)', tintaMuitoFraca: 'rgba(16,17,21,0.32)',
  preenchimento: 'rgba(16,17,21,0.06)', placeholder: 'rgba(16,17,21,0.40)',
  selecao: '#101115', selecaoTexto: '#FFFFFF',               // chip ativo, stepper
  cta: '#101115', ctaTexto: '#FFFFFF', ctaIcone: '#B9EE8C',    // botão principal
  destaque: '#B9EE8C', destaqueTexto: '#073D30',               // botão "destaque", aba ativa
  interruptorOn: '#56D622', interruptorOff: '#D9DEDA', interruptorBotao: '#FFFFFF',
  sobreposicao: 'rgba(16,17,21,0.42)', alcaSheet: '#C9CDC8',
  navFundo: 'rgba(255,255,255,0.92)', navInativo: 'rgba(16,17,21,0.60)',
  sucesso: ['#E7F6DC', '#1E5A12'], atencao: ['#FFF1DF', '#7A4200'], erro: ['#FDECEF', '#C42B3F'],
  info: ['#F3ECFB', '#5E3391'], azul: ['#D6E6FF', '#1D4E89'], neutro: ['#ECEDEA', '#3A403E'],
  textoErro: '#C42B3F', link: '#073D30',
  // Mídia genérica do produto por categoria [fundo, ícone] (tokens.md · "Categorias de produto").
  categoria: {
    salgados: ['#FCE7C8', '#8A4B00'], bebidas: ['#D6E6FF', '#1D4E89'],
    doces: ['#E6DAF7', '#5E3391'], outros: ['#ECEDEA', '#3A403E'],
  },
};

const escuro = {
  nome: 'escuro',
  fundo: '#0B0F0D', superficie: '#171D1A', elevada: '#262D29', linha: '#262D29',
  tinta: '#F4F6F4', tintaSuave: 'rgba(244,246,244,0.72)', tintaFraca: 'rgba(244,246,244,0.56)', tintaMuitoFraca: 'rgba(244,246,244,0.32)',
  preenchimento: 'rgba(244,246,244,0.08)', placeholder: 'rgba(244,246,244,0.40)',
  selecao: '#F4F6F4', selecaoTexto: '#101115',
  cta: '#B9EE8C', ctaTexto: '#073D30', ctaIcone: '#073D30',   // no escuro o CTA vira verde suave
  destaque: '#B9EE8C', destaqueTexto: '#073D30',
  interruptorOn: '#56D622', interruptorOff: '#39413C', interruptorBotao: '#FFFFFF',
  sobreposicao: 'rgba(0,0,0,0.6)', alcaSheet: '#4A524D',
  navFundo: 'rgba(23,29,26,0.92)', navInativo: 'rgba(244,246,244,0.60)',
  sucesso: ['#1A2E17', '#9BDB7A'], atencao: ['#33240F', '#F2B866'], erro: ['#3A1519', '#F49AA6'],
  info: ['#261C33', '#C6A8F0'], azul: ['#15263D', '#8DB8F2'], neutro: ['#262D29', '#C9CEC9'],
  textoErro: '#F49AA6', link: '#B9EE8C',
  categoria: {
    salgados: ['#3A2A14', '#F2B866'], bebidas: ['#15263D', '#8DB8F2'],
    doces: ['#2A1F3A', '#C6A8F0'], outros: ['#262D29', '#C9CEC9'],
  },
};
export const temas = { claro, escuro };

// Selos de situação: o texto sempre aparece; a cor só reforça.
export const SELOS = {
 "Aberta": {
  "claro": {
   "fundo": "#ECEDEA",
   "tinta": "#3A403E"
  },
  "escuro": {
   "fundo": "#262D29",
   "tinta": "#C9CEC9"
  }
 },
 "Em preparação": {
  "claro": {
   "fundo": "#FFE9CC",
   "tinta": "#7A4200"
  },
  "escuro": {
   "fundo": "#33240F",
   "tinta": "#F2B866"
  }
 },
 "Pronta": {
  "claro": {
   "fundo": "#E3F7D2",
   "tinta": "#1E5A12"
  },
  "escuro": {
   "fundo": "#1A2E17",
   "tinta": "#9BDB7A"
  }
 },
 "Entregue": {
  "claro": {
   "fundo": "#EFE6FB",
   "tinta": "#5E3391"
  },
  "escuro": {
   "fundo": "#261C33",
   "tinta": "#C6A8F0"
  }
 },
 "Cancelada": {
  "claro": {
   "fundo": "#FDECEF",
   "tinta": "#9B1C2E"
  },
  "escuro": {
   "fundo": "#3A1519",
   "tinta": "#F49AA6"
  }
 },
 "A receber": {
  "claro": {
   "fundo": "#F3ECFB",
   "tinta": "#5E3391"
  },
  "escuro": {
   "fundo": "#261C33",
   "tinta": "#C6A8F0"
  }
 },
 "Recebido": {
  "claro": {
   "fundo": "#E3F7D2",
   "tinta": "#1E5A12"
  },
  "escuro": {
   "fundo": "#1A2E17",
   "tinta": "#9BDB7A"
  }
 },
 "Pendente": {
  "claro": {
   "fundo": "#ECEDEA",
   "tinta": "#3A403E"
  },
  "escuro": {
   "fundo": "#262D29",
   "tinta": "#C9CEC9"
  }
 },
 "Enviando": {
  "claro": {
   "fundo": "#D6E6FF",
   "tinta": "#1D4E89"
  },
  "escuro": {
   "fundo": "#15263D",
   "tinta": "#8DB8F2"
  }
 },
 "Enviada": {
  "claro": {
   "fundo": "#E3F7D2",
   "tinta": "#1E5A12"
  },
  "escuro": {
   "fundo": "#1A2E17",
   "tinta": "#9BDB7A"
  }
 },
 "Conflito": {
  "claro": {
   "fundo": "#FFE9CC",
   "tinta": "#7A4200"
  },
  "escuro": {
   "fundo": "#33240F",
   "tinta": "#F2B866"
  }
 },
 "Declarado": {
  "claro": {
   "fundo": "#ECEDEA",
   "tinta": "#3A403E"
  },
  "escuro": {
   "fundo": "#262D29",
   "tinta": "#C9CEC9"
  }
 },
 "Proprietária": {
  "claro": {
   "fundo": "#E7F6DC",
   "tinta": "#1E5A12"
  },
  "escuro": {
   "fundo": "#1A2E17",
   "tinta": "#9BDB7A"
  }
 },
 "Administrador": {
  "claro": {
   "fundo": "#D6E6FF",
   "tinta": "#1D4E89"
  },
  "escuro": {
   "fundo": "#15263D",
   "tinta": "#8DB8F2"
  }
 },
 "Funcionária": {
  "claro": {
   "fundo": "#ECEDEA",
   "tinta": "#3A403E"
  },
  "escuro": {
   "fundo": "#262D29",
   "tinta": "#C9CEC9"
  }
 },
 "Avança": {
  "claro": {
   "fundo": "#F3ECFB",
   "tinta": "#5E3391"
  },
  "escuro": {
   "fundo": "#261C33",
   "tinta": "#C6A8F0"
  }
 },
 "Estoque baixo": {
  "claro": {
   "fundo": "#FFF1DF",
   "tinta": "#7A4200"
  },
  "escuro": {
   "fundo": "#33240F",
   "tinta": "#F2B866"
  }
 },
 "Sem estoque": {
  "claro": {
   "fundo": "#ECEDEA",
   "tinta": "#3A403E"
  },
  "escuro": {
   "fundo": "#262D29",
   "tinta": "#C9CEC9"
  }
 },
 "Convite enviado": {
  "claro": {
   "fundo": "#FFF1DF",
   "tinta": "#7A4200"
  },
  "escuro": {
   "fundo": "#33240F",
   "tinta": "#F2B866"
  }
 }
};

// ---------------------------------------------------------------- Sombra e movimento
// boxShadow (string estilo web) existe na Nova Arquitetura (padrão no Expo). No escuro, sombras quase somem: use bordas/elevação de cor.
export const sombra = {
  claro: {
    nav: '0 8px 24px rgba(16,17,21,0.08)',
    botaoFlutuante: '0 2px 8px rgba(16,17,21,0.08)',
    interruptor: '0 2px 6px rgba(0,0,0,0.18)',
  },
  escuro: {
    nav: '0 8px 24px rgba(0,0,0,0.45)',
    botaoFlutuante: '0 2px 8px rgba(0,0,0,0.45)',
    interruptor: '0 2px 6px rgba(0,0,0,0.45)',
  },
};

// Curvas (cubic-bezier) e durações do design. Use com Easing.bezier do Reanimated.
export const movimento = {
  saida: [0.2, 0.8, 0.2, 1],      // padrão de entrada (sobe 12 px + aparece)
  sheet: [0.2, 0.9, 0.2, 1],
  rebote: [0.2, 1.5, 0.4, 1],     // selo de sucesso, contador do carrinho
  duracao: { toque: 200, entrada: 500, sheet: 450, rebote: 550, interruptor: 300, aba: 180, pulso: 700 },
  escalonamento: 60,              // atraso entre itens de uma lista que entra
  toqueEscala: 0.97,
  entradaDeslocamento: 12,
};

export function temaAtual(esquema) { return esquema === 'escuro' || esquema === 'dark' ? escuro : claro; }
