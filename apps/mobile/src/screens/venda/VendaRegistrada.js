import { useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { espaco, grade, medida, numero, raio, tipo } from '../../../theme';
import { RodapeFixo } from '../../components/Blocos';
import { Entrada, Rebote } from '../../components/Movimento';
import { CabecalhoV4 } from '../../components/TelaV4';
import { vibrar } from '../../components/Tocavel';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';
import { Botao, Icone } from '../acesso/componentes';

const formatarQuantidade = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

export default function VendaRegistrada({ venda, onNovaVenda, onVoltar, onDesfazer }) {
  const tema = useTema();
  const styles = useEstilos();
  const [erro, setErro] = useState('');
  const [alturaRodape, definirAlturaRodape] = useState(0);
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

  // Confirmação tátil da venda registrada (expo-haptics; silencioso no web).
  useEffect(() => { vibrar('sucesso'); }, []);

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
      <ScrollView contentContainerStyle={[styles.conteudo, { paddingBottom: alturaRodape + espaco.x4 }]}>
        <CabecalhoV4 tema={tema} icone="close" onVoltar={onVoltar} titulo={titulo}
          tituloEstilo={[tipo.apoioForte, numero, { color: tema.tintaFraca }]} />

        <View style={styles.confirmacao}>
          <Rebote style={styles.selo}>
            <Icone nome="check" tamanho={espaco.x8} cor={tema.destaqueTexto} traco={medida.traco.botao} />
          </Rebote>
          <View style={styles.textoConfirmacao}>
            <Text accessibilityRole="header" style={styles.titulo}>
              {venda.estadoSincronizacao === 'PENDENTE' ? 'Salva neste aparelho' : 'Venda registrada'}
            </Text>
            <Text style={styles.apoio}>
              {venda.estadoSincronizacao === 'PENDENTE'
                ? 'Pendente de envio. Ainda não confirmada pelo servidor.'
                : 'Recebimento ainda não informado.'}
            </Text>
          </View>
        </View>

        <Entrada indice={1} style={styles.ticket}>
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
                <LinhaTicket rotulo="Recebido em dinheiro" valor={formatarCentavos(venda.entregueCentavos)} apoio styles={styles} />
                <LinhaTicket rotulo="Troco devolvido" valor={formatarCentavos(venda.trocoCentavos)} destaque styles={styles} />
              </>
            )}
          </View>
          {data && <Text style={styles.data}>{data} · {hora}</Text>}
        </Entrada>

        <Entrada indice={2} style={styles.acoes}>
          <View style={styles.acao}><Botao variante="secundario" tamanho="medio" icone="share" onPress={compartilhar}>Enviar recibo</Botao></View>
          <View style={styles.acao}><Botao variante="secundario" tamanho="medio" icone="undo" onPress={onDesfazer}>Desfazer</Botao></View>
        </Entrada>
        {erro ? <Text accessibilityLiveRegion="polite" style={styles.erro}>{erro}</Text> : null}
      </ScrollView>
      <RodapeFixo onAltura={definirAlturaRodape}>
        <Botao icone="plus" haptico onPress={onNovaVenda}>Próxima venda</Botao>
      </RodapeFixo>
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

const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  tela: { flex: 1, backgroundColor: tema.fundo },
  conteudo: { paddingHorizontal: grade.margem },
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
  centavos: { color: tema.tintaMuitoFraca },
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
  acao: { flex: 1, minWidth: 0 },
  erro: { ...tipo.apoio, color: tema.textoErro, marginTop: espaco.x2 },
}));
