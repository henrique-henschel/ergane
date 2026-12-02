import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { espaco, grade, medida, numero, raio, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { TituloSecao } from '../../components/Blocos';
import { FileiraChips, Stepper } from '../../components/Controles';
import LocalizacaoDaVenda from '../../components/LocalizacaoDaVenda';
import { MidiaProduto } from '../../components/Midia';
import { Entrada, Rebote, useTransicoes } from '../../components/Movimento';
import { NotaV4, TelaV4 } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
import { criarUseEstilos } from '../../hooks/useTema';
import { capturarLocalizacao, criarPermissaoLocalizacao } from '../../services/localizacaoVenda';
import { formatarCentavos, formatarEntradaDinheiro } from '../../utils/dinheiro';
import { Botao, Campo, Icone } from '../acesso/componentes';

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

// "Como recebeu?" (Revisar.png). "Depois" = forma não informada; Cartão abre débito/crédito (valores da API).
const opcoesRecebimento = [
  { id: 'PIX', rotulo: 'Pix', icone: 'pix' },
  { id: 'DINHEIRO', rotulo: 'Dinheiro', icone: 'cash' },
  { id: 'CARTAO', rotulo: 'Cartão', icone: 'card' },
  { id: 'DEPOIS', rotulo: 'Depois', icone: 'clock' },
];
const opcoesCartao = [{ id: 'CARTAO_DEBITO', rotulo: 'Débito' }, { id: 'CARTAO_CREDITO', rotulo: 'Crédito' }];
const CEDULAS = [500, 1000, 2000, 5000, 10000, 20000];

/** Sugestões de valor entregue: o exato e as duas próximas notas acima do total. */
function sugestoesEntregue(totalCentavos) {
  const notas = [];
  for (const passo of CEDULAS) {
    const valor = Math.ceil(totalCentavos / passo) * passo;
    if (valor > totalCentavos && !notas.includes(valor)) notas.push(valor);
    if (notas.length === 2) break;
  }
  return notas;
}

const centavosParaEntrada = (centavos) => formatarEntradaDinheiro(String(centavos));
const reais = (centavos) => formatarCentavos(centavos).replace(/,00$/, '');

function TileRecebimento({ opcao, selecionada, desabilitada, onPress }) {
  const tema = useTema();
  const styles = useEstilos();
  const tinta = selecionada ? tema.selecaoTexto : tema.tinta;
  return (
    <Tocavel accessibilityRole="radio" accessibilityState={{ checked: selecionada, disabled: desabilitada }} haptico
      disabled={desabilitada} onPress={onPress}
      style={[styles.tile, { backgroundColor: selecionada ? tema.selecao : tema.superficie }]}>
      <Icone nome={opcao.icone} cor={tinta} tamanho={medida.icone.padrao} />
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[tipo.apoioForte, { color: tinta }]}>{opcao.rotulo}</Text>
    </Tocavel>
  );
}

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
  onAlterarQuantidade,
  onVoltar,
  onConfirmarVenda,
}) {
  const tema = useTema();
  const styles = useEstilos();
  const transicoes = useTransicoes();
  const [posicao, setPosicao] = useState({ estado: 'inicial' });
  const [cartaoAberto, setCartaoAberto] = useState(() => String(formaPagamento ?? '').startsWith('CARTAO'));
  const [parcelasCredito, setParcelasCredito] = useState(1);
  const [outroValor, setOutroValor] = useState(false);
  const capturaAtual = useRef(null);
  useEffect(() => () => { capturaAtual.current = null; }, []);
  const dinheiroAtivo = formaPagamento === 'DINHEIRO';
  const quantidadeTotal = carrinho.reduce((total, item) => total + item.quantidade, 0);
  const recebidoCentavos = Number(valorEntregue.replace(/\D/g, ''));
  const diferencaTroco = recebidoCentavos - totalCentavos;
  const bloqueiaEdicao = processando || tentativaPendente;
  const bloqueiaConfirmacao = processando || (!revisaoDesatualizada &&
    (!quantidadeTotal || carrinho.some(({ produto }) => produto.indisponivel)));
  const sugestoes = sugestoesEntregue(totalCentavos);
  const opcaoSelecionada = formaPagamento === 'DINHEIRO' || formaPagamento === 'PIX' ? formaPagamento
    : cartaoAberto || String(formaPagamento ?? '').startsWith('CARTAO') ? 'CARTAO'
      : formaPagamento == null ? 'DEPOIS' : null;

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

  function registrarPagamentoImediato() {
    if (bloqueiaConfirmacao) return;
    if (capturaAtual.current) removerLocalizacao();
    onConfirmarVenda(posicao.localizacao);
  }

  function escolherRecebimento(id) {
    setCartaoAberto(id === 'CARTAO');
    setOutroValor(false);
    if (id === 'CARTAO') {
      if (!String(formaPagamento ?? '').startsWith('CARTAO')) onFormaPagamento(null);
    } else {
      onFormaPagamento(id === 'DEPOIS' ? null : id);
      if (id === 'PIX') registrarPagamentoImediato();
    }
    if (id !== 'DINHEIRO') onValorEntregue('');
  }

  function alterarQuantidade(produto, quantidade) {
    if (quantidade <= 0) onRemoverItem(produto.id);
    else onAlterarQuantidade?.(produto.id, quantidade);
  }

  let rotuloConfirmar = `Confirmar venda de ${formatarCentavos(totalCentavos)}`;
  if (processando) rotuloConfirmar = 'Aguarde…';
  else if (revisaoDesatualizada) rotuloConfirmar = 'Atualizar produtos';
  else if (tentativaPendente) rotuloConfirmar = 'Verificar registro';

  const entregueSelecionado = outroValor ? 'OUTRO' : recebidoCentavos === totalCentavos && valorEntregue ? 'EXATO'
    : sugestoes.includes(recebidoCentavos) ? recebidoCentavos : valorEntregue ? 'OUTRO' : null;

  return (
    <TelaV4
      titulo="Revisar venda"
      onVoltar={onVoltar}
      cabecalhoDesabilitado={bloqueiaEdicao}
      gap={0}
      rodape={opcaoSelecionada === 'DEPOIS' ? (
        <Botao carregando={processando} desabilitado={bloqueiaConfirmacao} haptico="sucesso" onPress={confirmar}
          rotulo={rotuloConfirmar}>{rotuloConfirmar}</Botao>
      ) : null}
    >
      {mensagem && (
        <View style={styles.mensagem}>
          <NotaV4 tema={tema} cor={mensagem.erro ? tema.erro : tema.sucesso} icone={mensagem.erro ? 'alert' : 'check'}>
            {mensagem.texto}
          </NotaV4>
        </View>
      )}

      <Entrada style={[styles.cartao, { backgroundColor: tema.superficie }]}>
        {carrinho.map(({ produto, quantidade, precoAnterior }, indice) => (
          <Animated.View key={produto.id} {...transicoes}
            style={[styles.item, indice > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tema.linha }]}>
            <MidiaProduto nome={produto.nome} categoria={produto.categoria} tamanho={medida.lead} />
            <View style={styles.flexivel}>
              <Text numberOfLines={1} style={[tipo.corpoForte, { color: tema.tinta }]}>{produto.nome}</Text>
              <Text numberOfLines={2} style={[tipo.apoio, numero, { color: tema.tintaFraca }]}>
                {quantidade} × {formatarCentavos(produto.precoCentavos)} = {formatarCentavos(produto.precoCentavos * quantidade)}
              </Text>
              {precoAnterior != null && precoAnterior !== produto.precoCentavos && (
                <Text style={[tipo.apoio, { color: tema.atencao[1] }]}>Preço anterior {formatarCentavos(precoAnterior)}</Text>
              )}
              {produto.indisponivel && <Text style={[tipo.apoioForte, { color: tema.textoErro }]}>Produto indisponível</Text>}
            </View>
            {bloqueiaEdicao ? (
              <Text style={[tipo.corpoForte, numero, { color: tema.tinta }]}>{quantidade}</Text>
            ) : (
              <Stepper valor={quantidade} rotulo={produto.nome} minimo={0}
                onMenos={() => alterarQuantidade(produto, quantidade - 1)}
                onMais={() => alterarQuantidade(produto, quantidade + 1)} />
            )}
          </Animated.View>
        ))}
        <View style={[styles.total, { borderTopColor: tema.linha }]}>
          <Text style={[tipo.apoio, styles.flexivel, { color: tema.tintaSuave }]}>Total</Text>
          <Rebote chave={totalCentavos}>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={[tipo.dinheiro, { color: tema.tinta }]}>
              {formatarCentavos(totalCentavos)}
            </Text>
          </Rebote>
        </View>
      </Entrada>

      <TituloSecao titulo="Como recebeu?" />
      <Entrada indice={1} style={styles.tiles}>
        {opcoesRecebimento.map((opcao) => (
          <TileRecebimento key={opcao.id} opcao={opcao} selecionada={opcaoSelecionada === opcao.id}
            desabilitada={bloqueiaEdicao} onPress={() => escolherRecebimento(opcao.id)} />
        ))}
      </Entrada>

      {opcaoSelecionada === 'CARTAO' && (
        <Animated.View {...transicoes} style={[styles.cartaoRecebimento, { backgroundColor: tema.superficie }]}>
          <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Tipo de cartão</Text>
          <FileiraChips segmentado rotulo="Tipo de cartão" valor={formaPagamento} onChange={(id) => {
            onFormaPagamento(id);
            if (id === 'CARTAO_DEBITO') registrarPagamentoImediato();
          }}
            opcoes={opcoesCartao.map((opcao) => ({ ...opcao, desabilitado: bloqueiaEdicao }))} tema={tema} />
          {formaPagamento === 'CARTAO_CREDITO' && (
            <View style={styles.parcelas}>
              <View style={styles.resumoParcelas}>
                <View style={[styles.caixaParcela, { backgroundColor: tema.fundo }]}>
                  <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Parcelas</Text>
                  <Text style={[tipo.secao, { color: tema.tinta }]}>{parcelasCredito}×</Text>
                </View>
                <View style={styles.valorParcela}>
                  <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Valor por parcela</Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={[tipo.corpoForte, numero, { color: tema.tinta }]}>
                    {formatarCentavos(Math.ceil(totalCentavos / parcelasCredito))}
                  </Text>
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup"
                accessibilityLabel="Quantidade de parcelas no crédito" contentContainerStyle={styles.carrosselParcelas}>
                {Array.from({ length: 12 }, (_, indice) => indice + 1).map((quantidade) => {
                  const selecionada = parcelasCredito === quantidade;
                  return (
                    <Tocavel key={quantidade} accessibilityRole="radio"
                      accessibilityState={{ checked: selecionada, disabled: bloqueiaEdicao }}
                      disabled={bloqueiaEdicao} haptico onPress={() => {
                        setParcelasCredito(quantidade);
                        registrarPagamentoImediato();
                      }}
                      style={[styles.opcaoCarrossel, { backgroundColor: selecionada ? tema.selecao : tema.fundo }]}>
                      <Text style={[tipo.corpoForte, { color: selecionada ? tema.selecaoTexto : tema.tinta }]}>{quantidade}</Text>
                    </Tocavel>
                  );
                })}
              </ScrollView>
              <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>A escolha ainda não é salva no registro da venda.</Text>
            </View>
          )}
        </Animated.View>
      )}

      {opcaoSelecionada === 'DEPOIS' && (
        <Animated.View {...transicoes} style={styles.mensagem}>
          <NotaV4 tema={tema}>A forma de pagamento fica sem informar. Você registra o recebimento depois, na venda.</NotaV4>
        </Animated.View>
      )}

      {dinheiroAtivo && (
        <Animated.View {...transicoes} style={[styles.cartaoRecebimento, { backgroundColor: tema.superficie }]}>
          <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>O cliente entregou</Text>
          <FileiraChips quebrar rotulo="Valor entregue" valor={entregueSelecionado} tema={tema}
            opcoes={[
              { id: 'EXATO', rotulo: 'Exato' },
              ...sugestoes.map((valor) => ({ id: valor, rotulo: reais(valor) })),
              { id: 'OUTRO', rotulo: 'Outro' },
            ].map((opcao) => ({ ...opcao, desabilitado: bloqueiaEdicao }))}
            onChange={(id) => {
              setOutroValor(id === 'OUTRO');
              if (id === 'EXATO') onValorEntregue(centavosParaEntrada(totalCentavos));
              else if (id === 'OUTRO') onValorEntregue('');
              else onValorEntregue(centavosParaEntrada(id));
              if (id !== 'OUTRO') registrarPagamentoImediato();
            }} />
          {entregueSelecionado === 'OUTRO' && (
            <Campo rotulo="Valor entregue" prefixo="R$" keyboardType="number-pad" placeholder="0,00" fundo={tema.fundo}
              value={valorEntregue} editable={!bloqueiaEdicao} maxLength={17} autoFocus
              onChangeText={(texto) => {
                const valor = formatarEntradaDinheiro(texto);
                onValorEntregue(valor);
                if (Number(valor.replace(/\D/g, '')) >= totalCentavos) registrarPagamentoImediato();
              }} />
          )}
          {valorEntregue ? (
            <View accessible accessibilityLiveRegion="polite"
              style={[styles.troco, { backgroundColor: diferencaTroco < 0 ? tema.atencao[0] : tema.sucesso[0] }]}>
              <Text style={[tipo.corpoForte, styles.flexivel, { color: diferencaTroco < 0 ? tema.atencao[1] : tema.sucesso[1] }]}>
                {diferencaTroco < 0 ? 'Falta receber' : 'Devolver de troco'}
              </Text>
              <Text style={[tipo.secao, numero, { color: diferencaTroco < 0 ? tema.atencao[1] : tema.sucesso[1] }]}>
                {formatarCentavos(Math.abs(diferencaTroco))}
              </Text>
            </View>
          ) : null}
        </Animated.View>
      )}

      <View style={styles.localizacao}>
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
      </View>
    </TelaV4>
  );
}

// Revisar.png / EscuroRevisar.png: itens e total no mesmo card, recebimento em tiles, troco em "sucesso".
const useEstilos = criarUseEstilos(() => StyleSheet.create({
  flexivel: { flex: 1, minWidth: 0 },
  mensagem: { marginBottom: espaco.x4 },
  cartao: { borderRadius: raio.r28, paddingHorizontal: espaco.x4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: espaco.x3, paddingVertical: espaco.x3, minHeight: medida.linha },
  total: {
    flexDirection: 'row', alignItems: 'flex-end', gap: espaco.x2, paddingTop: espaco.x4, paddingBottom: espaco.x4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tiles: { flexDirection: 'row', gap: espaco.x2 },
  tile: {
    flex: 1, minWidth: 0, minHeight: medida.linha + espaco.x4, borderRadius: raio.r20,
    alignItems: 'center', justifyContent: 'center', gap: espaco.x2, paddingHorizontal: espaco.x1,
  },
  cartaoRecebimento: { marginTop: espaco.x4, borderRadius: raio.r28, padding: espaco.x4 + espaco.x1, gap: espaco.x3 },
  parcelas: { gap: espaco.x2 },
  resumoParcelas: { flexDirection: 'row', alignItems: 'stretch', gap: espaco.x3 },
  caixaParcela: { minWidth: espaco.x10 * 3, borderRadius: raio.r20, padding: espaco.x4, justifyContent: 'center', gap: espaco.x1 },
  valorParcela: { flex: 1, minWidth: 0, justifyContent: 'center', gap: espaco.x1 },
  carrosselParcelas: { gap: espaco.x2, paddingVertical: espaco.x1 },
  opcaoCarrossel: {
    minWidth: medida.alvoMinimo, minHeight: medida.alvoMinimo, borderRadius: raio.pilula,
    alignItems: 'center', justifyContent: 'center',
  },
  troco: {
    borderRadius: raio.r20, paddingHorizontal: espaco.x4, paddingVertical: espaco.x3,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x2,
  },
  localizacao: { marginTop: grade.secaoTopo },
}));
