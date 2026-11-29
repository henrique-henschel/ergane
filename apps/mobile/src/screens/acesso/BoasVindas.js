import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { acesso, espaco, marca, medida, raio, temas, tipo } from '../../../theme';
import { Botao, Icone, Nota, TelaAcesso } from './componentes';

const claro = temas.claro;

function Ilustracao() {
  return (
    <View style={styles.ilustracao} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.cartao, styles.vendido]}>
        <Text style={[tipo.apoio, { color: claro.tintaFraca }]} allowFontScaling={false}>Vendido hoje</Text>
        <Text style={[tipo.titulo, { color: claro.tinta }]} allowFontScaling={false}>
          R$ 248<Text style={{ color: claro.placeholder }}>,00</Text>
        </Text>
        <View style={styles.progresso}><View style={styles.progressoVendido} /></View>
      </View>
      <View style={[styles.cartao, styles.receber]}>
        <Text style={[tipo.apoioForte, styles.receberTexto]} allowFontScaling={false}>A receber</Text>
        <Text style={[tipo.secao, styles.receberTexto]} allowFontScaling={false}>R$ 68,00</Text>
      </View>
      <View style={[styles.cartao, styles.produto]}>
        <Icone nome="pastel" cor={acesso.ilustracaoProdutoTexto} />
        <View>
          <Text style={[tipo.corpoForte, styles.produtoTexto]} allowFontScaling={false}>Pastel de carne</Text>
          <Text style={[tipo.apoio, styles.produtoTexto]} allowFontScaling={false}>2 × R$ 8,00</Text>
        </View>
      </View>
      <View style={styles.vendaRegistrada}>
        <Icone nome="check" cor={marca.forest} tamanho={espaco.x4} />
        <Text style={[tipo.apoioForte, { color: marca.forest }]} allowFontScaling={false}>Venda registrada</Text>
      </View>
    </View>
  );
}

export function BoasVindas({ onEntrar, onCriarConta, mensagem }) {
  const emFoco = useIsFocused();
  return (
    <TelaAcesso
      cor={marca.forest}
      rodape={(
        <>
          {mensagem && <Nota>{mensagem}</Nota>}
          <Botao variante="destaque" onPress={onCriarConta}>Criar conta grátis</Botao>
          <Botao variante="contorno" onPress={onEntrar}>Já tenho conta</Botao>
        </>
      )}
    >
      {emFoco && <StatusBar style="light" />}
      <Text style={[tipo.titulo, styles.marca]}>ergane</Text>
      <Ilustracao />
      <Text accessibilityRole="header" style={[tipo.titulo, styles.titulo]}>
        {'Seu negócio,\nno seu ritmo.'}
      </Text>
      <Text style={[tipo.corpo, styles.subtitulo]}>
        Venda, acompanhe encomendas e entenda seus números.
      </Text>
    </TelaAcesso>
  );
}

const styles = StyleSheet.create({
  marca: { color: marca.limeSuave, marginTop: espaco.x2 },
  ilustracao: { height: acesso.ilustracaoAltura, marginTop: espaco.x6 },
  cartao: { position: 'absolute', padding: espaco.x4, borderRadius: raio.r28 },
  vendido: {
    top: espaco.x8,
    left: 0,
    width: '67%',
    backgroundColor: claro.superficie,
    transform: [{ rotate: '-4deg' }],
  },
  receber: {
    top: espaco.x2,
    right: 0,
    minWidth: '43%',
    backgroundColor: marca.lavanda,
    gap: espaco.x3,
    transform: [{ rotate: '6deg' }],
  },
  receberTexto: { color: acesso.ilustracaoContaTexto },
  progresso: {
    height: espaco.x2,
    marginTop: espaco.x3,
    backgroundColor: claro.elevada,
    borderRadius: raio.pilula,
    overflow: 'hidden',
  },
  progressoVendido: { height: '100%', width: '83%', backgroundColor: marca.forest },
  produto: {
    bottom: espaco.x10,
    right: espaco.x4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.x4,
    backgroundColor: acesso.ilustracaoProdutoFundo,
    transform: [{ rotate: '-3deg' }],
  },
  produtoTexto: { color: acesso.ilustracaoProdutoTexto },
  vendaRegistrada: {
    position: 'absolute',
    bottom: 0,
    left: espaco.x6,
    minHeight: medida.pilulaPequena,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.x2,
    paddingHorizontal: espaco.x4,
    borderRadius: raio.pilula,
    backgroundColor: marca.limeSuave,
    transform: [{ rotate: '2deg' }],
  },
  titulo: { color: acesso.marcaTexto, marginTop: espaco.x10 },
  subtitulo: { color: acesso.marcaTextoSuave, marginTop: espaco.x3 },
});
