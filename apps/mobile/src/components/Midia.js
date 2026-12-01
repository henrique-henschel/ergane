import { StyleSheet, Text, View } from 'react-native';
import { marca, medida, opacidade, raio, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { Icone } from '../screens/acesso/componentes';
import { iniciais, representacaoDoProduto } from '../utils/produtoIcone';

// Proporções de ilustração (fração do lado menor da mídia). No card de 390, a mídia tem 147 (163 − 2 × 8).
const MIDIA_CARD_REFERENCIA = 147;
const PROPORCAO = {
  lista: { icone: 0.5, marca: 0 },
  previa: { icone: 0.42, marca: 0 },
  card: { icone: medida.cardProduto.iconeMidia / MIDIA_CARD_REFERENCIA, marca: medida.cardProduto.marcaDagua / MIDIA_CARD_REFERENCIA },
  hero: { icone: 0.42, marca: 1.05 },
};

/**
 * Mídia genérica do produto sem foto: fundo da categoria, ícone central e (card/hero) marca-d'água.
 * `variante`: lista (40–48) · previa (96) · card (lado do card) · hero (largura total).
 */
export function MidiaProduto({
  nome, categoria, corCard, variante = 'lista', tamanho = medida.midiaLista, altura, esgotado = false, tema: temaProp, children, style,
}) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const rep = representacaoDoProduto(nome, categoria, tema, corCard);
  const largura = tamanho;
  const alto = altura ?? tamanho;
  const lado = Math.min(largura, alto);
  const proporcao = PROPORCAO[variante];
  const fundo = esgotado ? tema.neutro[0] : rep.fundo;
  const tinta = esgotado ? tema.neutro[1] : rep.tinta;
  const raioMidia = variante === 'lista' ? raio.r12 : variante === 'previa' || variante === 'card' ? raio.r20 : raio.r28;
  const traco = variante === 'lista' ? medida.traco.lista : medida.traco.produto;

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.midia, { width: largura, height: alto, borderRadius: raioMidia, backgroundColor: fundo }, style]}
    >
      <View style={[styles.centro, esgotado && styles.esgotado]}>
        {proporcao.marca > 0 && rep.tipo === 'icone' && (
          <View style={[styles.marca, {
            right: medida.cardProduto.marcaDaguaRecuo.direita, bottom: medida.cardProduto.marcaDaguaRecuo.base,
          }]}>
            <Icone nome={rep.icone} cor={tinta} tamanho={lado * proporcao.marca} traco={traco} />
          </View>
        )}
        {rep.tipo === 'icone' ? (
          <Icone nome={rep.icone} cor={tinta} tamanho={lado * proporcao.icone} traco={traco} />
        ) : (
          <Text maxFontSizeMultiplier={1.2} style={[variante === 'lista' ? tipo.apoioForte : tipo.secao, { color: tinta }]}>
            {rep.texto}
          </Text>
        )}
      </View>
      {children}
    </View>
  );
}

const CORES_AVATAR = ['azul', 'atencao', 'info', 'sucesso', 'neutro'];

/** Avatar com iniciais. `marca` = fundo forest e letras verde suave (você/negócio); senão, cor estável pelo nome. */
export function Avatar({ nome, tamanho = medida.avatar, destaque = false, tema: temaProp }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const indice = [...String(nome || '')].reduce((soma, letra) => soma + letra.charCodeAt(0), 0) % CORES_AVATAR.length;
  const [fundo, tinta] = destaque ? [marca.forest, marca.limeSuave] : tema[CORES_AVATAR[indice]];
  return (
    <View importantForAccessibility="no" style={[styles.avatar, { width: tamanho, height: tamanho, backgroundColor: fundo }]}>
      <Text maxFontSizeMultiplier={1.2} style={[tamanho >= medida.avatarGrande ? tipo.corpoForte : tipo.apoioForte, { color: tinta }]}>
        {iniciais(nome)}
      </Text>
    </View>
  );
}

/** Lead circular de 40 com ícone (linhas de lista). `cor` = par [fundo, tinta] do tema. */
export function LeadIcone({ icone, cor, tema: temaProp }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const [fundo, tinta] = cor ?? [tema.preenchimento, tema.tinta];
  return (
    <View importantForAccessibility="no" style={[styles.avatar, { width: medida.lead, height: medida.lead, backgroundColor: fundo }]}>
      <Icone nome={icone} cor={tinta} />
    </View>
  );
}

const styles = StyleSheet.create({
  midia: { overflow: 'hidden' },
  centro: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  esgotado: { opacity: opacidade.esgotado },
  marca: { position: 'absolute', opacity: opacidade.marcaDagua, transform: [{ rotate: medida.cardProduto.marcaDaguaGiro }] },
  avatar: { borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
});

