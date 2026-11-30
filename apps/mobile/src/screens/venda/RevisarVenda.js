import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import Header from '../../components/Header';
import { espaco, medida, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { formatarCentavos, formatarEntradaDinheiro } from '../../utils/dinheiro';

const formasPagamento = [
  ['PIX', 'Pix'],
  ['CARTAO_CREDITO', 'Crédito'],
  ['CARTAO_DEBITO', 'Débito'],
];

export default function RevisarVenda({
  carrinho,
  totalCentavos,
  formaPagamento,
  onFormaPagamento,
  valorEntregue,
  onValorEntregue,
  mensagem,
  processando,
  tentativaPendente,
  revisaoDesatualizada,
  onAtualizarRevisao,
  onRemoverItem,
  onVoltar,
  onConfirmarVenda,
  onAbrirTroco,
}) {
  const tema = useTema();
  const dinheiroAtivo = formaPagamento === 'DINHEIRO';
  const quantidadeTotal = carrinho.reduce((total, item) => total + item.quantidade, 0);
  const recebidoCentavos = Number(valorEntregue.replace(/\D/g, ''));
  const diferencaTroco = recebidoCentavos - totalCentavos;
  const bloqueiaEdicao = processando || tentativaPendente;
  const bloqueiaConfirmacao = processando || (!revisaoDesatualizada &&
    (!quantidadeTotal || carrinho.some(({ produto }) => produto.indisponivel)));

  function alternarForma(forma) {
    const novaForma = formaPagamento === forma ? null : forma;
    onFormaPagamento(novaForma);
    if (novaForma !== 'DINHEIRO') onValorEntregue('');
  }

  let rotuloConfirmar = 'Confirmar venda';
  if (processando) rotuloConfirmar = 'Aguarde…';
  else if (revisaoDesatualizada) rotuloConfirmar = 'Atualizar produtos';
  else if (tentativaPendente) rotuloConfirmar = 'Verificar registro';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Header onVoltar={bloqueiaEdicao ? undefined : onVoltar} modoVoltar />

        <Text style={styles.titulo}>Revisar venda</Text>
        <Text style={styles.subtitulo}>Confira os {quantidadeTotal} itens antes de registrar.</Text>

        {mensagem && (
          <Text
            accessibilityRole={mensagem.erro ? 'alert' : undefined}
            accessibilityLiveRegion="polite"
            style={[styles.mensagem, tipo.apoio, { color: mensagem.erro ? tema.textoErro : tema.link }]}
          >
            {mensagem.texto}
          </Text>
        )}

        <View style={styles.listaProdutos}>
          {carrinho.map(({ produto, quantidade, precoAnterior }) => (
            <View key={produto.id} style={styles.cardProduto}>
              <Text style={styles.nomeProduto}>{produto.nome}</Text>
              <Text style={styles.precoProduto}>
                {quantidade} × {formatarCentavos(produto.precoCentavos)} = {
                  formatarCentavos(produto.precoCentavos * quantidade)
                }
              </Text>
              {precoAnterior != null && precoAnterior !== produto.precoCentavos && (
                <Text style={styles.precoProduto}>Preço anterior {formatarCentavos(precoAnterior)}</Text>
              )}
              {produto.indisponivel && (
                <Text style={[tipo.apoio, { color: tema.textoErro }]}>Produto indisponível</Text>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Remover ${produto.nome}`}
                accessibilityState={{ disabled: bloqueiaEdicao }}
                disabled={bloqueiaEdicao}
                onPress={() => onRemoverItem(produto.id)}
                style={styles.removerItem}
              >
                <Text style={styles.precoProduto}>Remover</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <View style={styles.cardTotal}>
          <Text style={styles.rotuloTotal}>Total da venda</Text>
          <Text style={styles.valorTotal}>{formatarCentavos(totalCentavos)}</Text>
          <Text style={styles.descricaoTotal}>{quantidadeTotal} unidades na venda</Text>
        </View>

        <View style={styles.cardRecebimento}>
          <Text style={styles.tituloRecebimento}>Forma de pagamento</Text>
          <Text style={styles.subtituloRecebimento}>Informação opcional da venda.</Text>

          <View style={styles.opcoesPagamento}>
            {formasPagamento.map(([forma, rotulo]) => {
              const selecionada = formaPagamento === forma;
              return (
                <TouchableOpacity
                  key={forma}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: bloqueiaEdicao, selected: selecionada }}
                  disabled={bloqueiaEdicao}
                  style={[styles.opcaoPagamento, selecionada && styles.opcaoSelecionada]}
                  onPress={() => alternarForma(forma)}
                >
                  <Text style={[styles.textoOpcao, selecionada && styles.textoOpcaoSelecionada]}>{rotulo}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.separadorDinheiro} />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: bloqueiaEdicao, selected: dinheiroAtivo }}
            disabled={bloqueiaEdicao}
            style={[styles.opcaoDinheiro, dinheiroAtivo && styles.opcaoDinheiroAtiva]}
            onPress={() => alternarForma('DINHEIRO')}
          >
            <Text style={[styles.textoDinheiro, dinheiroAtivo && styles.textoDinheiroAtivo]}>Dinheiro</Text>
          </TouchableOpacity>

          <Text style={styles.rotuloCampo}>Valor entregue para calcular o troco</Text>
          <TextInput
            accessibilityLabel="Valor entregue para calcular o troco"
            style={[styles.campoRecebido, dinheiroAtivo && styles.campoRecebidoAtivo]}
            value={dinheiroAtivo && valorEntregue ? `R$ ${valorEntregue}` : ''}
            onChangeText={(texto) => onValorEntregue(formatarEntradaDinheiro(texto))}
            placeholder="R$ 0,00"
            placeholderTextColor="#A99EAC"
            keyboardType="numeric"
            editable={dinheiroAtivo && !bloqueiaEdicao}
            maxLength={17}
          />

          <View style={styles.cabecalhoCampoTroco}>
            <Text style={styles.rotuloCampoTroco}>Troco</Text>
            {dinheiroAtivo && !bloqueiaEdicao && (
              <TouchableOpacity accessibilityRole="button" onPress={onAbrirTroco}>
                <Text style={styles.linkTroco}>Troco sem complicar ›</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.campoTroco}>
            <Text style={styles.valorTroco}>
              {dinheiroAtivo && valorEntregue
                ? diferencaTroco < 0
                  ? `Falta ${formatarCentavos(-diferencaTroco)}`
                  : formatarCentavos(diferencaTroco)
                : '—'}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.areaBotao}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled: bloqueiaConfirmacao, busy: processando }}
          disabled={bloqueiaConfirmacao}
          style={[styles.botaoConfirmar, bloqueiaConfirmacao && styles.botaoDesativado]}
          onPress={revisaoDesatualizada ? onAtualizarRevisao : onConfirmarVenda}
        >
          <Text style={styles.textoBotaoConfirmar}>{rotuloConfirmar}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F3F6',
  },
  conteudo: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 20,
  },
  titulo: {
    fontSize: 25,
    fontWeight: '600',
    color: '#402044',
    marginTop: 10,
  },
  subtitulo: {
    fontSize: 13,
    color: '#827787',
    marginTop: 5,
    marginBottom: 18,
  },
  mensagem: { marginBottom: espaco.x3 },
  removerItem: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
  botaoDesativado: { opacity: 0.5 },
  listaProdutos: {
    gap: 10,
  },
  cardProduto: {
    backgroundColor: '#F8E9CC',
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  nomeProduto: {
    fontSize: 14,
    fontWeight: '600',
    color: '#402044',
  },
  precoProduto: {
    fontSize: 12,
    color: '#827787',
  },
  cardTotal: {
    backgroundColor: '#063D2E',
    borderRadius: 17,
    padding: 17,
    marginTop: 18,
  },
  rotuloTotal: {
    fontSize: 12,
    color: '#FFFFFF',
  },
  valorTotal: {
    fontSize: 28,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 8,
  },
  descricaoTotal: {
    fontSize: 11,
    color: '#FFFFFF',
    marginTop: 8,
  },
  cardRecebimento: {
    backgroundColor: '#EFE3F4',
    borderRadius: 16,
    padding: 15,
    marginTop: 12,
  },
  tituloRecebimento: {
    fontSize: 14,
    fontWeight: '600',
    color: '#402044',
  },
  subtituloRecebimento: {
    fontSize: 12,
    color: '#827787',
    marginTop: 5,
    marginBottom: 14,
  },
  opcoesPagamento: {
    flexDirection: 'row',
    gap: 8,
  },
  opcaoPagamento: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  opcaoSelecionada: {
    backgroundColor: '#063D2E',
    borderColor: '#063D2E',
  },
  textoOpcao: {
    fontSize: 12,
    fontWeight: '600',
    color: '#402044',
  },
  textoOpcaoSelecionada: {
    color: '#FFFFFF',
  },
  separadorDinheiro: {
    height: 1,
    backgroundColor: '#D8C9DC',
    marginTop: 16,
    marginBottom: 2,
  },
  // Botão Dinheiro
  opcaoDinheiro: {
    alignSelf: 'flex-start',
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'transparent',
    marginTop: 14,
  },
  opcaoDinheiroAtiva: {
    backgroundColor: '#063D2E',
    borderColor: '#063D2E',
  },
  textoDinheiro: {
    fontSize: 12,
    fontWeight: '600',
    color: '#402044',
  },
  textoDinheiroAtivo: {
    color: '#FFFFFF',
  },

  // Campo Recebido
  rotuloCampo: {
    fontSize: 12,
    fontWeight: '600',
    color: '#402044',
    marginTop: 14,
    marginBottom: 7,
  },
  campoRecebido: {
    backgroundColor: '#E5DCE8',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: '#402044',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  campoRecebidoAtivo: {
    backgroundColor: '#FFFFFF',
    borderColor: '#063D2E',
  },

  // Campo Troco
  cabecalhoCampoTroco: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 7,
  },
  rotuloCampoTroco: {
    fontSize: 12,
    fontWeight: '600',
    color: '#402044',
  },
  linkTroco: {
    fontSize: 12,
    fontWeight: '600',
    color: '#063D2E',
  },
  campoTroco: {
    backgroundColor: '#E5DCE8',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  valorTroco: {
    fontSize: 14,
    fontWeight: '600',
    color: '#063D2E',
  },

  areaBotao: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#F5F3F6',
  },
  botaoConfirmar: {
    backgroundColor: '#063D2E',
    borderRadius: 13,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoBotaoConfirmar: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
