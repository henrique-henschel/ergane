import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { espaco, medida, numero, raio, sombra, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { Icone } from '../screens/acesso/componentes';
import { formatarCentavos } from '../utils/dinheiro';
import { Selo, Stepper } from './Controles';
import { MidiaProduto } from './Midia';
import { useTransicoes } from './Movimento';
import { Tocavel } from './Tocavel';

/**
 * Card de produto da grade de 2 colunas (Vender). Largura = `grade.duasColunas(largura da tela)`.
 * Fora do carrinho: botão "+" sobre a mídia. No carrinho: borda interna de 2 em `tinta` e stepper sobre a mídia.
 * `selo`: { texto, tipo: 'restam' | 'esgotado' }.
 */
export function CardProduto({ produto, largura, quantidade = 0, selo, onAdicionar, onMenos, onMais, onPress }) {
  const tema = useTema();
  const transicoes = useTransicoes();
  const ladoMidia = largura - medida.cardProduto.padding * 2;
  const topoAcao = medida.cardProduto.padding + ladoMidia - medida.cardProduto.botaoAdd - medida.cardProduto.padding;
  const esgotado = selo?.tipo === 'esgotado';
  const semPreco = produto.precoCentavos == null;
  const noCarrinho = quantidade > 0;

  return (
    <View style={[styles.card, {
        width: largura, backgroundColor: tema.superficie,
        boxShadow: noCarrinho ? `inset 0 0 0 ${medida.bordaSelecao}px ${tema.tinta}` : undefined,
      }]}
    >
      <Tocavel accessibilityRole="button"
        accessibilityLabel={`${produto.nome}, ${semPreco ? 'preço indisponível' : formatarCentavos(produto.precoCentavos)}${noCarrinho ? `, ${quantidade} no carrinho` : ''}`}
        accessibilityState={{ disabled: esgotado || semPreco }} disabled={esgotado || semPreco} haptico
        onPress={onPress ?? onAdicionar} style={styles.conteudo}>
      <MidiaProduto variante="card" nome={produto.nome} categoria={produto.categoria} corCard={produto.corCard} tamanho={ladoMidia} esgotado={esgotado}>
        {selo && (
          <View style={styles.selo}>
            <Selo grande texto={selo.texto}
              cor={esgotado ? [tema.cta, tema.ctaTexto] : [tema.superficie, tema.textoErro]} />
          </View>
        )}
      </MidiaProduto>
      <Text numberOfLines={2} style={[tipo.corpoForte, styles.nome, { color: tema.tinta }]}>{produto.nome}</Text>
      <Text numberOfLines={1} style={[tipo.corpo, numero, styles.preco, { color: tema.tintaSuave }]}>
        {semPreco ? 'Preço indisponível' : formatarCentavos(produto.precoCentavos)}
      </Text>
      </Tocavel>

      {noCarrinho ? (
        <Animated.View {...transicoes} style={[styles.stepper, { top: topoAcao }]}>
          <Stepper variante="escuro" valor={quantidade} rotulo={produto.nome} onMenos={onMenos} onMais={onMais} />
        </Animated.View>
      ) : !esgotado && !semPreco && (
        <Animated.View {...transicoes} style={[styles.adicionar, { top: topoAcao }]}>
          <Tocavel accessibilityRole="button" accessibilityLabel={`Adicionar ${produto.nome}`} haptico onPress={onAdicionar}
            style={[styles.botaoAdicionar, { backgroundColor: tema.superficie, boxShadow: sombra[tema.nome].botaoFlutuante }]}>
            <Icone nome="plus" cor={tema.tinta} tamanho={medida.icone.botao} traco={medida.traco.add} />
          </Tocavel>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: medida.cardProduto.raio, padding: medida.cardProduto.padding },
  conteudo: { borderRadius: medida.cardProduto.raio },
  selo: { position: 'absolute', left: espaco.x2, top: espaco.x2 },
  nome: { marginTop: espaco.x3, marginHorizontal: espaco.x2, minHeight: medida.cardProduto.nomeAltura },
  preco: { marginTop: espaco.x1, marginHorizontal: espaco.x2, marginBottom: espaco.x1 },
  adicionar: { position: 'absolute', right: espaco.x4 },
  botaoAdicionar: {
    width: medida.cardProduto.botaoAdd, height: medida.cardProduto.botaoAdd, borderRadius: raio.pilula,
    alignItems: 'center', justifyContent: 'center',
  },
  stepper: { position: 'absolute', left: espaco.x4, right: espaco.x4 },
});
