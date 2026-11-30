import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import {
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Header from '../../components/Header';
import { espaco, grade, medida, raio, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { criarUseEstilos } from '../../hooks/useTema';
import { formatarCentavos, formatarEntradaDinheiro } from '../../utils/dinheiro';
import { capturarLocalizacao, criarPermissaoLocalizacao } from '../../services/localizacaoVenda';
import LocalizacaoDaVenda from '../../components/LocalizacaoDaVenda';

const chavePermissao = 'ergane.localizacao.solicitada';
const permissaoLocalizacao = criarPermissaoLocalizacao({
  consultar: Location.getForegroundPermissionsAsync,
  solicitar: Location.requestForegroundPermissionsAsync,
  jaSolicitada: async () => Platform.OS === 'android' && await SecureStore.getItemAsync(chavePermissao) === '1',
  registrarSolicitacao: async () => {
    if (Platform.OS === 'android') await SecureStore.setItemAsync(chavePermissao, '1');
  },
});

const mensagemLocalizacao = {
  inicial: 'Se quiser, guarde o local desta venda.',
  obtendo: 'Obtendo localização… Você pode confirmar a venda sem esperar.',
  obtida: 'Localização adicionada ao rascunho da venda.',
  recusada: 'Você pode seguir sem localização ou liberar o acesso nos ajustes do aparelho.',
  indisponivel: 'Localização indisponível. Confira os serviços do dispositivo ou siga sem ela.',
  imprecisa: 'A localização está pouco precisa. Tente novamente ou siga sem ela.',
  timeout: 'A busca demorou demais. Tente novamente ou siga sem localização.',
};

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
}) {
  const tema = useTema();
  const styles = useEstilos();
  const { bottom } = useSafeAreaInsets();
  const [posicao, setPosicao] = useState({ estado: 'inicial' });
  const capturaAtual = useRef(null);
  useEffect(() => () => { capturaAtual.current = null; }, []);
  const dinheiroAtivo = formaPagamento === 'DINHEIRO';
  const quantidadeTotal = carrinho.reduce((total, item) => total + item.quantidade, 0);
  const recebidoCentavos = Number(valorEntregue.replace(/\D/g, ''));
  const diferencaTroco = recebidoCentavos - totalCentavos;
  const bloqueiaEdicao = processando || tentativaPendente;
  const bloqueiaConfirmacao = processando || (!revisaoDesatualizada &&
    (!quantidadeTotal || carrinho.some(({ produto }) => produto.indisponivel)));

  async function adicionarLocalizacao() {
    if (bloqueiaEdicao || capturaAtual.current) return;
    const captura = {};
    capturaAtual.current = captura;
    setPosicao({ estado: 'obtendo' });
    const resultado = await capturarLocalizacao({
      temServico: Location.hasServicesEnabledAsync,
      continua: () => capturaAtual.current === captura,
      solicitarPermissao: permissaoLocalizacao,
      obterPosicao: () => Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced, mayShowUserSettingsDialog: false,
      }),
    });
    if (capturaAtual.current !== captura) return;
    capturaAtual.current = null;
    setPosicao(resultado);
  }

  function removerLocalizacao() {
    capturaAtual.current = null;
    setPosicao({ estado: 'inicial' });
  }

  function confirmar() {
    if (revisaoDesatualizada) {
      onAtualizarRevisao();
      return;
    }
    if (capturaAtual.current) removerLocalizacao();
    onConfirmarVenda(posicao.localizacao);
  }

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
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Header
          onVoltar={bloqueiaEdicao ? undefined : onVoltar}
          onNotificationsPress={bloqueiaEdicao ? null : undefined}
          modoVoltar
        />

        <Text accessibilityRole="header" style={styles.titulo}>Revisar venda</Text>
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
            placeholderTextColor={tema.placeholder}
            keyboardType="numeric"
            editable={dinheiroAtivo && !bloqueiaEdicao}
            maxLength={17}
          />

          <View style={styles.cabecalhoCampoTroco}>
            <Text style={styles.rotuloCampoTroco}>Troco</Text>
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
        <LocalizacaoDaVenda
          mensagem={mensagemLocalizacao[posicao.estado]}
          registrada={posicao.estado === 'obtida'}
          ocupada={posicao.estado === 'obtendo'}
          desabilitada={bloqueiaEdicao}
          rotuloAcao={posicao.estado === 'obtida' ? 'Remover localização'
            : posicao.estado === 'obtendo' ? 'Cancelar captura'
              : posicao.estado === 'recusada' && Platform.OS === 'android' ? 'Abrir ajustes do aparelho' : 'Usar localização atual'}
          onAcao={posicao.estado === 'obtida' || posicao.estado === 'obtendo' ? removerLocalizacao
            : posicao.estado === 'recusada' && Platform.OS === 'android'
              ? () => Linking.openSettings().then(removerLocalizacao).catch(() => {}) : adicionarLocalizacao}
        />
      </ScrollView>

      <View style={[styles.areaBotao, { paddingBottom: Math.max(bottom, espaco.x6) }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled: bloqueiaConfirmacao, busy: processando }}
          disabled={bloqueiaConfirmacao}
          style={[styles.botaoConfirmar, bloqueiaConfirmacao && styles.botaoDesativado]}
          onPress={confirmar}
        >
          <Text style={styles.textoBotaoConfirmar}>{rotuloConfirmar}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Cores do V4 (Revisar.png): cards em superfície, opções em "elevada" e a escolhida em "seleção",
// troco no par semântico de sucesso, CTA do tema.
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tema.fundo,
  },
  conteudo: {
    paddingHorizontal: grade.margem,
    paddingTop: espaco.x4,
    paddingBottom: espaco.x4,
  },
  titulo: {
    ...tipo.secao,
    color: tema.tinta,
    marginTop: espaco.x3,
  },
  subtitulo: {
    ...tipo.apoio,
    color: tema.tintaSuave,
    marginTop: espaco.x1,
    marginBottom: espaco.x4,
  },
  mensagem: { marginBottom: espaco.x3 },
  removerItem: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
  botaoDesativado: { opacity: 0.5 },
  listaProdutos: {
    gap: 10,
  },
  cardProduto: {
    backgroundColor: tema.superficie,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  nomeProduto: {
    fontSize: 14,
    fontWeight: '600',
    color: tema.tinta,
  },
  precoProduto: {
    fontSize: 12,
    color: tema.tintaSuave,
  },
  cardTotal: {
    backgroundColor: tema.superficie,
    borderRadius: 17,
    padding: 17,
    marginTop: 18,
  },
  rotuloTotal: {
    fontSize: 12,
    color: tema.tintaSuave,
  },
  valorTotal: {
    fontSize: 28,
    fontWeight: '600',
    color: tema.tinta,
    marginTop: 8,
  },
  descricaoTotal: {
    fontSize: 11,
    color: tema.tintaFraca,
    marginTop: 8,
  },
  cardRecebimento: {
    backgroundColor: tema.superficie,
    borderRadius: 16,
    padding: 15,
    marginTop: 12,
  },
  tituloRecebimento: {
    fontSize: 14,
    fontWeight: '600',
    color: tema.tinta,
  },
  subtituloRecebimento: {
    fontSize: 12,
    color: tema.tintaSuave,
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
    backgroundColor: tema.elevada,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  opcaoSelecionada: {
    backgroundColor: tema.selecao,
    borderColor: tema.selecao,
  },
  textoOpcao: {
    fontSize: 12,
    fontWeight: '600',
    color: tema.tinta,
  },
  textoOpcaoSelecionada: {
    color: tema.selecaoTexto,
  },
  separadorDinheiro: {
    height: 1,
    backgroundColor: tema.linha,
    marginTop: 16,
    marginBottom: 2,
  },
  // Botão Dinheiro
  opcaoDinheiro: {
    alignSelf: 'flex-start',
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 10,
    backgroundColor: tema.elevada,
    borderWidth: 1,
    borderColor: 'transparent',
    marginTop: 14,
  },
  opcaoDinheiroAtiva: {
    backgroundColor: tema.selecao,
    borderColor: tema.selecao,
  },
  textoDinheiro: {
    fontSize: 12,
    fontWeight: '600',
    color: tema.tinta,
  },
  textoDinheiroAtivo: {
    color: tema.selecaoTexto,
  },

  // Campo Recebido
  rotuloCampo: {
    fontSize: 12,
    fontWeight: '600',
    color: tema.tinta,
    marginTop: 14,
    marginBottom: 7,
  },
  campoRecebido: {
    backgroundColor: tema.elevada,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: tema.tinta,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  campoRecebidoAtivo: {
    backgroundColor: tema.superficie,
    borderColor: tema.tinta,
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
    color: tema.tinta,
  },
  campoTroco: {
    backgroundColor: tema.sucesso[0],
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  valorTroco: {
    fontSize: 14,
    fontWeight: '600',
    color: tema.sucesso[1],
  },

  areaBotao: {
    paddingHorizontal: grade.margem,
    paddingTop: espaco.x3,
    backgroundColor: tema.fundo,
  },
  botaoConfirmar: {
    backgroundColor: tema.cta,
    minHeight: medida.botao,
    borderRadius: raio.pilula,
    paddingVertical: espaco.x3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoBotaoConfirmar: {
    ...tipo.corpoForte,
    color: tema.ctaTexto,
  },
}));
