import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { formatarSaldo } from '../../utils/produtoExibicao';

const TIPOS_AJUSTE = ['Entrada', 'Perda', 'Contagem'];

function arredondarSaldo(numero) {
  return Math.round(numero * 1000) / 1000;
}

function IconeFechar({ cor = '#171716' }) {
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

function IconeMenos({ cor = '#171716' }) {
  return <View style={{ width: 14, height: 2, borderRadius: 1, backgroundColor: cor }} />;
}

function IconeMais({ cor = '#A9F07E' }) {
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
  fontRegular,
  fontMedium,
  fontSemiBold,
  fontBold,
}) {
  const [montado, setMontado] = useState(visivel);
  const [tipoAjuste, setTipoAjuste] = useState('Entrada');
  const [valor, setValor] = useState(null);

  const animacao = useRef(new Animated.Value(0)).current;

  const saldoAtual = produto?.quantidade?.saldo;
  const possuiSaldo = saldoAtual !== null && saldoAtual !== undefined;
  const estoqueAtual = possuiSaldo ? Number(saldoAtual) : null;

  useEffect(() => {
    if (visivel) {
      setTipoAjuste(possuiSaldo ? 'Entrada' : 'Contagem');
      setValor(null);
      setMontado(true);
      Animated.timing(animacao, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (montado) {
      Animated.timing(animacao, {
        toValue: 0,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setMontado(false);
        }
      });
    }
  }, [visivel, possuiSaldo]);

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
    if (!salvando) {
      onFechar?.();
    }
  }

  function confirmar() {
    if (!salvando && ajusteValido && onConfirmar) {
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
          <Pressable style={StyleSheet.absoluteFill} onPress={fecharSeguro} />
        </Animated.View>

        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          {/* Alça superior */}
          <View style={styles.handleWrapper}>
            <View style={styles.handle} />
          </View>

          {/* Cabeçalho do modal */}
          <View style={styles.cabecalho}>
            <View style={styles.cabecalhoTexto}>
              <Text style={[styles.titulo, fontBold ? { fontFamily: fontBold } : null]}>
                Ajustar estoque
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.subtitulo, fontRegular ? { fontFamily: fontRegular } : null]}
              >
                {produto.nomeExibicao || produto.nome} · {subtituloEstoque}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.botaoFechar}
              onPress={fecharSeguro}
              disabled={salvando}
            >
              <IconeFechar cor="#171716" />
            </TouchableOpacity>
          </View>

          {/* Tipo de ajuste */}
          <Text style={[styles.rotuloSecao, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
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
                  accessibilityState={{ disabled: desabilitado, selected: ativo }}
                >
                  <Text
                    style={[
                      styles.tipoTexto,
                      fontMedium ? { fontFamily: fontMedium } : null,
                      ativo && styles.tipoTextoAtivo,
                      ativo && fontSemiBold ? { fontFamily: fontSemiBold } : null,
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
            >
              <IconeMenos cor="#171716" />
            </TouchableOpacity>

            <View style={styles.valorCentro}>
              <Text style={[styles.valorPrincipal, fontBold ? { fontFamily: fontBold } : null]}>
                {textoPrincipal}
              </Text>
              <Text style={[styles.valorUnidades, fontRegular ? { fontFamily: fontRegular } : null]}>
                {valor === 1 ? 'unidade' : 'unidades'}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.botaoMais}
              onPress={aumentar}
              disabled={salvando}
            >
              <IconeMais cor="#A9F07E" />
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
                <Text style={[styles.textoAtalho, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
                  {tipoAjuste === 'Perda' ? `-${item}` : `+${item}`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Resultado previsto */}
          {ajusteValido && (
            <View style={styles.bannerResultado}>
              <Text style={[styles.textoFicaCom, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
                Fica com
              </Text>
              <Text style={[styles.textoResultadoUn, fontBold ? { fontFamily: fontBold } : null]}>
                {formatarSaldo(novoEstoque)} un.
              </Text>
            </View>
          )}

          {erro ? (
            <View style={styles.cardErro} accessibilityLiveRegion="polite">
              <Text style={[styles.cardErroTexto, fontMedium ? { fontFamily: fontMedium } : null]}>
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
              <ActivityIndicator color="#FFFFFF" accessibilityLabel="Salvando ajuste de estoque" />
            ) : (
              <Text style={[styles.textoConfirmar, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
                Confirmar ajuste
              </Text>
            )}
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 20, 18, 0.42)',
  },
  sheet: {
    backgroundColor: '#F6F5F0',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 26,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  handleWrapper: {
    alignItems: 'center',
    marginBottom: 14,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D4D3CE',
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
    fontSize: 20,
    fontWeight: '700',
    color: '#171716',
    letterSpacing: -0.3,
  },
  subtitulo: {
    fontSize: 13,
    color: '#7A7A75',
    marginTop: 3,
  },
  botaoFechar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  rotuloSecao: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#2B2B28',
    marginBottom: 10,
  },
  tiposLinha: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  tipoBotao: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipoBotaoAtivo: {
    backgroundColor: '#171716',
  },
  tipoTexto: {
    fontSize: 13,
    fontWeight: '500',
    color: '#2B2B28',
  },
  tipoTextoAtivo: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  cardStepper: {
    backgroundColor: '#FFFFFF',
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
    backgroundColor: '#F3F2ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoMais: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#171716',
    alignItems: 'center',
    justifyContent: 'center',
  },
  valorCentro: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  valorPrincipal: {
    fontSize: 34,
    fontWeight: '700',
    color: '#171716',
    letterSpacing: -0.8,
  },
  valorUnidades: {
    fontSize: 12,
    color: '#7A7A75',
    marginTop: -2,
  },
  atalhosLinha: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  botaoAtalho: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoAtalho: {
    fontSize: 13,
    fontWeight: '600',
    color: '#171716',
  },
  bannerResultado: {
    backgroundColor: '#E2F5D2',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  textoFicaCom: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E5E16',
  },
  textoResultadoUn: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E5E16',
  },
  cardErro: {
    backgroundColor: '#FDECEC',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  cardErroTexto: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: '#8A1F1F',
  },
  botaoConfirmar: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#171716',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoConfirmarDesabilitado: {
    opacity: 0.7,
  },
  textoConfirmar: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
