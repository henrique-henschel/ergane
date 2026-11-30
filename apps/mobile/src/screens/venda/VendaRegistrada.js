import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { espaco, grade, medida, movimento, numero, raio, tipo } from '../../../theme';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';
import { Icone } from '../acesso/componentes';

const formatarQuantidade = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

export default function VendaRegistrada({ venda, onNovaVenda, onVoltar, onDesfazer }) {
  const tema = useTema();
  const styles = useEstilos();
  const { bottom } = useSafeAreaInsets();
  const movimentoReduzido = useMovimentoReduzido();
  const [escala] = useState(() => new Animated.Value(1));
  const [erro, setErro] = useState('');
  const titulo = `Venda #${venda.id.slice(-4)}`;
  const total = formatarCentavos(paraCentavos(venda.totalRegistrado));
  const [inteiro, centavos] = total.split(',');
  const instante = venda.confirmadaEm;
  const data = instante?.toLocaleDateString('pt-BR');
  const hora = instante?.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const itens = (venda.itens ?? []).map((item) => {
    const nome = [item.nome, item.diferenciador].filter(Boolean).join(' · ');
    const subtotalCentavos = paraCentavos(item.subtotal);
    return {
      id: item.id,
      rotulo: `${formatarQuantidade.format(item.quantidade)} × ${nome}`,
      valor: subtotalCentavos === null ? null : formatarCentavos(subtotalCentavos),
    };
  });

  useEffect(() => {
    if (movimentoReduzido) {
      escala.setValue(1);
      return;
    }
    escala.setValue(0.3);
    const animacao = Animated.timing(escala, {
      toValue: 1,
      duration: movimento.duracao.rebote,
      easing: Easing.bezier(...movimento.rebote),
      useNativeDriver: true,
    });
    animacao.start();
    return () => animacao.stop();
  }, [escala, movimentoReduzido]);

  async function compartilhar() {
    setErro('');
    try {
      await Share.share({
        title: titulo,
        message: [
          titulo,
          ...itens.map(({ rotulo, valor }) => valor ? `${rotulo} — ${valor}` : rotulo),
          `Total da venda: ${total}`,
          'Recebimento não informado.',
        ].join('\n'),
      });
    } catch {
      setErro('Não foi possível compartilhar o recibo neste dispositivo.');
    }
  }

  return (
    <View style={styles.tela}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar confirmação da venda"
            onPress={onVoltar}
            style={({ pressed }) => [styles.fechar, pressed && styles.pressionado]}
          >
            <Icone nome="close" cor={tema.tinta} />
          </Pressable>
          <Text accessibilityLabel={`Venda ${venda.id}`} style={styles.numeroVenda}>{titulo}</Text>
          <View style={styles.espacador} />
        </View>

        <View style={styles.confirmacao}>
          <Animated.View style={[styles.selo, { transform: [{ scale: escala }] }]}>
            <Icone nome="check" tamanho={espaco.x8} cor={tema.destaqueTexto} />
          </Animated.View>
          <View style={styles.textoConfirmacao}>
            <Text accessibilityRole="header" style={styles.titulo}>Venda registrada</Text>
            <Text style={styles.apoio}>Recebimento ainda não informado.</Text>
          </View>
        </View>

        <View style={styles.ticket}>
          <View style={styles.total}>
            <Text style={styles.apoio}>Total</Text>
            <Text accessibilityLabel={total} maxFontSizeMultiplier={1.2} style={styles.dinheiro}>
              {inteiro}<Text style={styles.centavos}>,{centavos}</Text>
            </Text>
          </View>
          <View style={styles.divisoria} importantForAccessibility="no">
            <View style={[styles.recorte, styles.recorteEsquerdo]} />
            <View style={[styles.recorte, styles.recorteDireito]} />
          </View>
          <View style={styles.itens}>
            {itens.map(({ id, rotulo, valor }) => (
              <LinhaTicket key={id ?? rotulo} rotulo={rotulo} valor={valor} styles={styles} />
            ))}
            {venda.entregueCentavos != null && (
              <>
                <LinhaTicket rotulo="Valor entregue em dinheiro" valor={formatarCentavos(venda.entregueCentavos)} apoio styles={styles} />
                <LinhaTicket rotulo="Troco calculado" valor={formatarCentavos(venda.trocoCentavos)} destaque styles={styles} />
              </>
            )}
          </View>
          {data && <Text style={styles.data}>Confirmação em {data} · {hora}</Text>}
        </View>

        <View style={styles.acoes}>
          <AcaoTicket icone="share" rotulo="Enviar recibo" onPress={compartilhar} tema={tema} styles={styles} />
          <AcaoTicket icone="undo" rotulo="Desfazer" onPress={onDesfazer} tema={tema} styles={styles} />
        </View>
        {erro ? <Text accessibilityLiveRegion="polite" style={styles.erro}>{erro}</Text> : null}
      </ScrollView>
      <View style={[styles.rodape, { paddingBottom: Math.max(bottom, espaco.x6) }]}>
        <Pressable
          accessibilityRole="button"
          onPress={onNovaVenda}
          style={({ pressed }) => [styles.proxima, pressed && styles.pressionado]}
        >
          <Icone nome="plus" cor={tema.ctaIcone} />
          <Text style={styles.proximaTexto}>Próxima venda</Text>
        </Pressable>
      </View>
    </View>
  );
}

function LinhaTicket({ rotulo, valor, apoio, destaque, styles }) {
  const texto = destaque ? styles.linhaDestaqueTexto : apoio ? styles.linhaApoio : styles.linhaTexto;
  return (
    <View style={[styles.linha, destaque && styles.linhaDestaque]}>
      <Text style={[texto, styles.itemRotulo]}>{rotulo}</Text>
      {valor ? <Text style={[texto, numero, styles.itemValor]}>{valor}</Text> : null}
    </View>
  );
}

function AcaoTicket({ icone, rotulo, onPress, tema, styles }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.acao, pressed && styles.pressionado]}
    >
      <Icone nome={icone} cor={tema.tinta} tamanho={tipo.apoio.lineHeight} />
      <Text style={styles.acaoTexto}>{rotulo}</Text>
    </Pressable>
  );
}

const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  tela: { flex: 1, backgroundColor: tema.fundo },
  conteudo: { paddingHorizontal: grade.margem, paddingBottom: espaco.x4 },
  cabecalho: { flexDirection: 'row', minHeight: medida.cabecalho, alignItems: 'center' },
  fechar: {
    width: medida.botaoIcone, height: medida.botaoIcone, borderRadius: raio.pilula,
    backgroundColor: tema.superficie, alignItems: 'center', justifyContent: 'center',
  },
  espacador: { width: medida.botaoIcone },
  numeroVenda: { ...tipo.apoioForte, ...numero, flex: 1, textAlign: 'center', color: tema.tintaFraca },
  confirmacao: { flexDirection: 'row', alignItems: 'center', gap: espaco.x4, marginTop: espaco.x4 },
  selo: {
    width: medida.linha, height: medida.linha, borderRadius: raio.pilula,
    alignItems: 'center', justifyContent: 'center', backgroundColor: tema.destaque,
  },
  textoConfirmacao: { flex: 1, minWidth: 0 },
  titulo: { ...tipo.secao, color: tema.tinta },
  apoio: { ...tipo.apoio, color: tema.tintaFraca },
  ticket: {
    overflow: 'hidden', marginTop: espaco.x6, borderRadius: raio.r28,
    padding: espaco.x5, backgroundColor: tema.superficie,
  },
  total: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
    flexWrap: 'wrap', columnGap: espaco.x2,
  },
  dinheiro: { ...tipo.dinheiro, color: tema.tinta, textAlign: 'right' },
  centavos: { color: tema.tintaFraca },
  divisoria: { position: 'relative', marginVertical: espaco.x5, borderTopWidth: 1, borderColor: tema.linha, borderStyle: 'dashed' },
  recorte: {
    position: 'absolute', top: -espaco.x3, width: espaco.x6, height: espaco.x6,
    borderRadius: raio.pilula, backgroundColor: tema.fundo,
  },
  recorteEsquerdo: { left: -espaco.x8 },
  recorteDireito: { right: -espaco.x8 },
  itens: { gap: espaco.x2 },
  linha: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: espaco.x2 },
  linhaTexto: { ...tipo.corpo, color: tema.tinta },
  linhaApoio: { ...tipo.corpo, color: tema.tintaSuave },
  itemRotulo: { flex: 1, minWidth: 0 },
  itemValor: { flexShrink: 0 },
  linhaDestaque: {
    paddingHorizontal: espaco.x3, paddingVertical: espaco.x2, minHeight: medida.alvoMinimo,
    alignItems: 'center', marginHorizontal: -espaco.x1, borderRadius: raio.r12, backgroundColor: tema.sucesso[0],
  },
  linhaDestaqueTexto: { ...tipo.corpoForte, color: tema.sucesso[1] },
  data: { ...tipo.apoio, ...numero, textAlign: 'center', marginTop: espaco.x4, color: tema.tintaFraca },
  acoes: { flexDirection: 'row', gap: espaco.x4, marginTop: espaco.x4 },
  acao: {
    flex: 1, flexDirection: 'row', minHeight: medida.botaoMedio, alignItems: 'center',
    justifyContent: 'center', gap: espaco.x2, paddingHorizontal: espaco.x2, paddingVertical: espaco.x1,
    backgroundColor: tema.superficie, borderRadius: raio.pilula,
  },
  acaoTexto: { ...tipo.apoioForte, flexShrink: 1, color: tema.tinta },
  erro: { ...tipo.apoio, color: tema.textoErro, marginTop: espaco.x2 },
  rodape: { paddingTop: espaco.x2, paddingHorizontal: grade.margem },
  proxima: {
    minHeight: medida.botao, padding: espaco.x3, borderRadius: raio.pilula, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: espaco.x2, backgroundColor: tema.cta,
  },
  proximaTexto: { ...tipo.corpoForte, color: tema.ctaTexto, flexShrink: 1 },
  pressionado: { opacity: 0.76 },
}));
