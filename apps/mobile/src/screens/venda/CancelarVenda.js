import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { espaco, grade, medida, raio, tipo } from '../../../theme';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { formatarCentavos } from '../../utils/dinheiro';
import { Icone } from '../acesso/componentes';

export default function CancelarVenda({ numeroVenda, recebidoCentavos, onFechar }) {
  const tema = useTema();
  const styles = useEstilos();
  const { bottom, left, right } = useSafeAreaInsets();
  const movimentoReduzido = useMovimentoReduzido();
  const mensagemRecebimento = recebidoCentavos == null
    ? 'O valor recebido ainda não foi informado.'
    : recebidoCentavos > 0
      ? `${formatarCentavos(recebidoCentavos)} em recebimentos registrados.`
      : 'Nenhum recebimento informado nesta venda.';

  return (
    <Modal
      transparent
      visible
      animationType={movimentoReduzido ? 'none' : 'fade'}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onFechar}
    >
      <View style={styles.sobreposicao}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onFechar} />
        <View accessibilityViewIsModal style={styles.folha}>
          <View style={styles.alca} />
          <ScrollView
            bounces={false}
            contentContainerStyle={[
              styles.conteudo,
              {
                paddingBottom: Math.max(bottom, espaco.x6),
                paddingLeft: left + grade.margem,
                paddingRight: right + grade.margem,
              },
            ]}
          >
            <View style={styles.cabecalho}>
              <View style={styles.textos}>
                <Text accessibilityRole="header" style={styles.titulo}>Cancelar a venda #{numeroVenda}?</Text>
                <Text style={styles.descricao}>
                  A venda cancelada sai do total vendido e continua no histórico.
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar cancelamento" onPress={onFechar} style={styles.fechar}>
                <Icone nome="close" cor={tema.tinta} />
              </Pressable>
            </View>
            <View style={styles.aviso}>
              <Icone nome="info" cor={tema.info[1]} />
              <Text style={[styles.mensagem, { color: tema.info[1] }]}>{mensagemRecebimento}</Text>
            </View>
            <Text style={styles.descricao}>O cancelamento ainda não está disponível no aplicativo.</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: true }}
              disabled
              style={[styles.botao, styles.cancelar]}
            >
              <Text style={styles.cancelarTexto}>Cancelar venda</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onFechar} style={styles.botao}>
              <Text style={styles.manterTexto}>Manter venda</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  sobreposicao: { flex: 1, justifyContent: 'flex-end', backgroundColor: tema.sobreposicao },
  folha: {
    maxHeight: '90%', borderTopLeftRadius: raio.r32, borderTopRightRadius: raio.r32,
    backgroundColor: tema.fundo, paddingTop: espaco.x3,
  },
  alca: {
    width: medida.sheet.alca.largura, height: medida.sheet.alca.altura, borderRadius: raio.pilula,
    alignSelf: 'center', marginBottom: espaco.x4, backgroundColor: tema.alcaSheet,
  },
  conteudo: { gap: espaco.x4 },
  cabecalho: { flexDirection: 'row', alignItems: 'flex-start', gap: espaco.x3 },
  textos: { flex: 1, minWidth: 0, gap: espaco.x1 },
  titulo: { ...tipo.secao, color: tema.tinta },
  descricao: { ...tipo.corpo, color: tema.tintaSuave },
  fechar: {
    width: medida.botaoIcone, height: medida.botaoIcone, borderRadius: raio.pilula,
    alignItems: 'center', justifyContent: 'center', backgroundColor: tema.superficie,
  },
  aviso: { flexDirection: 'row', alignItems: 'center', padding: espaco.x4, gap: espaco.x3, borderRadius: raio.r20, backgroundColor: tema.info[0] },
  mensagem: { ...tipo.apoio, flex: 1, minWidth: 0 },
  botao: { minHeight: medida.botao, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center', padding: espaco.x3 },
  cancelar: { backgroundColor: tema.erro[0], opacity: 0.6 },
  cancelarTexto: { ...tipo.corpoForte, color: tema.erro[1] },
  manterTexto: { ...tipo.corpoForte, color: tema.tintaSuave },
}));
