import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { espaco, medida, numero, raio, tipo } from '../../../theme';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { formatarSaldo } from '../../utils/produtoExibicao';

const TIPOS_AJUSTE = ['Entrada', 'Perda', 'Contagem'];

function arredondarSaldo(numero) {
  return Math.round(numero * 1000) / 1000;
}

function IconeFechar({ cor }) {
  return (
    <View style={{ width: 14, height: 14, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: 14,
          height: 1.8,
          borderRadius: 1,
          backgroundColor: cor,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: 14,
          height: 1.8,
          borderRadius: 1,
          backgroundColor: cor,
          transform: [{ rotate: '-45deg' }],
        }}
      />
    </View>
  );
}

function IconeMenos({ cor }) {
  return <View style={{ width: 14, height: 2, borderRadius: 1, backgroundColor: cor }} />;
}

function IconeMais({ cor }) {
  return (
    <View style={{ width: 14, height: 14, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 14, height: 2, borderRadius: 1, backgroundColor: cor }} />
      <View style={{ position: 'absolute', width: 2, height: 14, borderRadius: 1, backgroundColor: cor }} />
    </View>
  );
}

export default function AjustarEstoque({
  visivel,
  produto,
  salvando = false,
  erro = null,
  onFechar,
  onConfirmar,
}) {
  const tema = useTema();
  const styles = useEstilos();
  const { bottom, left, right } = useSafeAreaInsets();
  const movimentoReduzido = useMovimentoReduzido();
  const [montado, setMontado] = useState(visivel);
  const [tipoAjuste, setTipoAjuste] = useState('Entrada');
  const [valor, setValor] = useState(null);

  const [animacao] = useState(() => new Animated.Value(0));
  const [arrasto] = useState(() => new Animated.Value(0));
  const montadoRef = useRef(visivel);
  const visivelAnterior = useRef(false);

  const saldoAtual = produto?.quantidade?.saldo;
  const possuiSaldo = saldoAtual !== null && saldoAtual !== undefined;
  const estoqueAtual = possuiSaldo ? Number(saldoAtual) : null;

  useEffect(() => {
    if (visivel && !visivelAnterior.current) {
      arrasto.setValue(0);
      setTipoAjuste(possuiSaldo ? 'Entrada' : 'Contagem');
      setValor(null);
      montadoRef.current = true;
      setMontado(true);
    }
    visivelAnterior.current = visivel;
    if (!montadoRef.current) return;
    if (movimentoReduzido) {
      animacao.setValue(visivel ? 1 : 0);
      if (!visivel) {
        montadoRef.current = false;
        setMontado(false);
      }
      return;
    }
    const transicao = Animated.timing(animacao, {
      toValue: visivel ? 1 : 0,
      duration: visivel ? 260 : 210,
      easing: visivel ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    });
    transicao.start(({ finished }) => {
      if (finished && !visivel) {
        montadoRef.current = false;
        setMontado(false);
      }
    });
    return () => transicao.stop();
  }, [animacao, arrasto, movimentoReduzido, possuiSaldo, visivel]);

  if (!montado || !produto) {
    return null;
  }

  function selecionarTipo(novoTipo) {
    setTipoAjuste(novoTipo);
    setValor(novoTipo === 'Contagem' ? estoqueAtual : null);
  }

  function diminuir() {
    setValor((atual) => Math.max(0, arredondarSaldo((atual ?? 0) - 1)));
  }

  function aumentar() {
    setValor((atual) => {
      const proximo = arredondarSaldo((atual ?? 0) + 1);
      if (tipoAjuste === 'Perda') {
        return Math.min(estoqueAtual, proximo);
      }
      return proximo;
    });
  }

  function aplicarAtalho(delta) {
    if (tipoAjuste === 'Perda') {
      setValor((atual) => Math.min(estoqueAtual, arredondarSaldo((atual ?? 0) + delta)));
      return;
    }
    setValor((atual) => arredondarSaldo((atual ?? 0) + delta));
  }

  const ajusteValido = valor !== null &&
    (tipoAjuste === 'Contagem' || (possuiSaldo && valor > 0));
  const novoEstoque = !ajusteValido
    ? null
    : tipoAjuste === 'Entrada'
      ? arredondarSaldo(estoqueAtual + valor)
      : tipoAjuste === 'Perda'
      ? Math.max(0, arredondarSaldo(estoqueAtual - valor))
      : arredondarSaldo(valor);

  const textoPrincipal = valor === null
    ? '—'
    : tipoAjuste === 'Entrada'
      ? `+${formatarSaldo(valor)}`
      : tipoAjuste === 'Perda'
      ? `-${formatarSaldo(valor)}`
      : `${formatarSaldo(valor)}`;

  const atalhos = tipoAjuste === 'Perda' ? [1, 5, 10] : [10, 20, 50];

  const subtituloEstoque = possuiSaldo
    ? `hoje ${formatarSaldo(estoqueAtual)} un.`
    : produto.quantidade?.situacao === 'SALDO_DESCONHECIDO'
    ? 'saldo desconhecido'
    : 'sem controle ativo';

  const translateY = animacao.interpolate({
    inputRange: [0, 1],
    outputRange: [480, 0],
  });

  const backdropOpacity = animacao.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  function fecharSeguro() {
    if (visivel && !salvando) {
      onFechar?.();
    }
  }

  function devolverAlca() {
    if (movimentoReduzido) arrasto.setValue(0);
    else Animated.timing(arrasto, { toValue: 0, duration: 140, useNativeDriver: true }).start();
  }

  const gestoAlca = PanResponder.create({
    onMoveShouldSetPanResponder: (_, { dx, dy }) =>
      visivel && !salvando && dy > 8 && dy > Math.abs(dx),
    onPanResponderMove: (_, { dy }) => {
      if (!movimentoReduzido) arrasto.setValue(Math.max(0, dy));
    },
    onPanResponderRelease: (_, { dy, vy }) => {
      if (dy > 72 || (dy > 24 && vy > 0.65)) fecharSeguro();
      else devolverAlca();
    },
    onPanResponderTerminate: devolverAlca,
  });

  function confirmar() {
    if (visivel && !salvando && ajusteValido && onConfirmar) {
      onConfirmar({
        tipoAjuste,
        valor,
        novoEstoque,
      });
    }
  }

  return (
    <Modal
      transparent
      visible={montado}
      animationType="none"
      statusBarTranslucent
      onRequestClose={fecharSeguro}
    >
      <View style={styles.overlayRoot}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={fecharSeguro} />
        </Animated.View>

        <Animated.View accessibilityViewIsModal style={[styles.sheet, {
          paddingBottom: Math.max(bottom, espaco.x6),
          paddingLeft: medida.sheet.padding + left,
          paddingRight: medida.sheet.padding + right,
          transform: [{ translateY: Animated.add(translateY, arrasto) }],
        }]}>
          {/* Alça superior */}
          <View style={styles.handleWrapper} {...gestoAlca.panHandlers}>
            <View style={styles.handle} />
          </View>
          <ScrollView style={styles.conteudoRolavel} bounces={false}>

          {/* Cabeçalho do modal */}
          <View style={styles.cabecalho}>
            <View style={styles.cabecalhoTexto}>
              <Text accessibilityRole="header" style={styles.titulo}>
                Ajustar estoque
              </Text>
              <Text
                numberOfLines={1}
                style={styles.subtitulo}
              >
                {produto.nomeExibicao || produto.nome} · {subtituloEstoque}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.botaoFechar}
              hitSlop={5}
              onPress={fecharSeguro}
              disabled={salvando}
              accessibilityRole="button"
              accessibilityLabel="Fechar ajuste de estoque"
              accessibilityState={{ disabled: salvando }}
            >
              <IconeFechar cor={tema.tinta} />
            </TouchableOpacity>
          </View>

          {/* Tipo de ajuste */}
          <Text style={styles.rotuloSecao}>
            Tipo de ajuste
          </Text>

          <View style={styles.tiposLinha}>
            {TIPOS_AJUSTE.map((tipo) => {
              const ativo = tipoAjuste === tipo;
              const desabilitado = salvando || (!possuiSaldo && tipo !== 'Contagem');
              return (
                <TouchableOpacity
                  key={tipo}
                  activeOpacity={0.8}
                  style={[styles.tipoBotao, ativo && styles.tipoBotaoAtivo]}
                  onPress={() => selecionarTipo(tipo)}
                  disabled={desabilitado}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: ativo, disabled: desabilitado }}
                >
                  <Text numberOfLines={1} maxFontSizeMultiplier={1.3}
                    style={[
                      styles.tipoTexto,
                      ativo && styles.tipoTextoAtivo,
                    ]}
                  >
                    {tipo}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Card de quantidade */}
          <View style={styles.cardStepper}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.botaoMenos}
              onPress={diminuir}
              disabled={salvando}
              accessibilityRole="button"
              accessibilityLabel="Diminuir quantidade"
            >
              <IconeMenos cor={tema.tinta} />
            </TouchableOpacity>

            <View style={styles.valorCentro} accessibilityLiveRegion="polite">
              <Text style={styles.valorPrincipal}>
                {textoPrincipal}
              </Text>
              <Text style={styles.valorUnidades}>
                {valor === 1 ? 'unidade' : 'unidades'}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.botaoMais}
              onPress={aumentar}
              disabled={salvando}
              accessibilityRole="button"
              accessibilityLabel="Aumentar quantidade"
            >
              <IconeMais cor={tema.ctaIcone} />
            </TouchableOpacity>
          </View>

          {/* Atalhos rápidos */}
          <View style={styles.atalhosLinha}>
            {atalhos.map((item) => (
              <TouchableOpacity
                key={item}
                activeOpacity={0.8}
                style={styles.botaoAtalho}
                onPress={() => aplicarAtalho(item)}
                disabled={salvando}
              >
                <Text style={styles.textoAtalho}>
                  {tipoAjuste === 'Perda' ? `-${item}` : `+${item}`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Resultado previsto */}
          {ajusteValido && (
            <View style={styles.bannerResultado}>
              <Text style={styles.textoFicaCom}>
                Fica com
              </Text>
              <Text style={styles.textoResultadoUn}>
                {formatarSaldo(novoEstoque)} un.
              </Text>
            </View>
          )}

          {erro ? (
            <View style={styles.cardErro} accessibilityLiveRegion="polite">
              <Text style={styles.cardErroTexto}>
                {erro}
              </Text>
            </View>
          ) : null}

          {/* Botão confirmar */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.botaoConfirmar, (salvando || !ajusteValido) && styles.botaoConfirmarDesabilitado]}
            onPress={confirmar}
            disabled={salvando || !ajusteValido}
            accessibilityRole="button"
            accessibilityState={{ busy: salvando, disabled: salvando || !ajusteValido }}
          >
            {salvando ? (
              <ActivityIndicator color={tema.ctaTexto} accessibilityLabel="Salvando ajuste de estoque" />
            ) : (
              <Text style={styles.textoConfirmar}>
                Confirmar ajuste
              </Text>
            )}
          </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

// Cores do V4 (AjustarEstoque.png / EscuroAjustarEstoque.png): sheet no fundo do tema sobre a
// sobreposição, opções em superfície e a escolhida em "seleção", "+" no par cta/ctaIcone,
// resultado no par semântico de sucesso. Sem sombras: a profundidade vem das superfícies.
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  overlayRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: tema.sobreposicao,
  },
  sheet: {
    maxHeight: '96%',
    backgroundColor: tema.fundo,
    borderTopLeftRadius: medida.sheet.raio,
    borderTopRightRadius: medida.sheet.raio,
    paddingTop: espaco.x2,
  },
  handleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 24,
  },
  conteudoRolavel: { flexGrow: 0, flexShrink: 1 },
  handle: {
    width: medida.sheet.alca.largura,
    height: medida.sheet.alca.altura,
    borderRadius: raio.pilula,
    backgroundColor: tema.alcaSheet,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  cabecalhoTexto: {
    flex: 1,
    paddingRight: 12,
  },
  titulo: {
    ...tipo.secao,
    color: tema.tinta,
  },
  subtitulo: {
    ...tipo.corpo,
    color: tema.tintaSuave,
    marginTop: 3,
  },
  botaoFechar: {
    width: medida.botaoIcone,
    height: medida.botaoIcone,
    borderRadius: raio.r24,
    backgroundColor: tema.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotuloSecao: {
    ...tipo.apoioForte,
    color: tema.tinta,
    marginBottom: 10,
  },
  tiposLinha: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  tipoBotao: {
    flex: 1,
    minHeight: medida.chip,
    borderRadius: raio.pilula,
    backgroundColor: tema.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipoBotaoAtivo: {
    backgroundColor: tema.selecao,
  },
  tipoTexto: {
    ...tipo.apoioForte,
    color: tema.tinta,
  },
  tipoTextoAtivo: {
    ...tipo.apoioForte,
    color: tema.selecaoTexto,
  },
  cardStepper: {
    backgroundColor: tema.superficie,
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  botaoMenos: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: tema.fundo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoMais: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: tema.cta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valorCentro: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  valorPrincipal: {
    ...tipo.titulo,
    ...numero,
    color: tema.tinta,
  },
  valorUnidades: {
    ...tipo.apoio,
    color: tema.tintaSuave,
    marginTop: -2,
  },
  atalhosLinha: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  botaoAtalho: {
    flex: 1,
    minHeight: medida.chip,
    borderRadius: raio.pilula,
    backgroundColor: tema.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoAtalho: {
    ...tipo.apoioForte,
    color: tema.tinta,
  },
  bannerResultado: {
    backgroundColor: tema.sucesso[0],
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  textoFicaCom: {
    ...tipo.corpoForte,
    color: tema.sucesso[1],
  },
  textoResultadoUn: {
    ...tipo.secao,
    ...numero,
    color: tema.sucesso[1],
  },
  cardErro: {
    backgroundColor: tema.erro[0],
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  cardErroTexto: {
    ...tipo.apoio,
    color: tema.erro[1],
  },
  botaoConfirmar: {
    minHeight: medida.botao,
    borderRadius: raio.pilula,
    backgroundColor: tema.cta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoConfirmarDesabilitado: {
    opacity: 0.7,
  },
  textoConfirmar: {
    ...tipo.corpoForte,
    color: tema.ctaTexto,
  },
}));
