import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts';
import { espaco, marca, medida, movimento, numero, raio, temas, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useSessao } from '../../auth/ProvedorSessao';
import { BotaoIcone, CartaoV4, ConsultaV4, LinhaV4, NotaV4, OpcoesV4, TelaV4 } from '../../components/TelaV4';
import { useConsultaDeTela } from '../../hooks/useConsultaDeTela';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { consultarVendasNoPeriodo, dataDoNegocio, detalharVendas, faturamentoPorSemana, mesDoRelatorio,
  resumirItensEVendas, rotuloDia, textoMoeda, totalVendas } from '../../services/relatorios';
import { paraCentavos } from '../../utils/dinheiro';
import { Icone } from '../acesso/componentes';

const metricas = [{ id: 'vendido', rotulo: 'Vendido' }, { id: 'recebido', rotulo: 'Recebido' }];

function useMesDeVendas(deslocamento) {
  const { conta } = useSessao();
  const { requisitar } = useNegocio();
  const hoje = dataDoNegocio(conta?.fusoHorario);
  const { de, ate, rotulo } = mesDoRelatorio(hoje, deslocamento);
  const consulta = useConsultaDeTela(useCallback((signal) => (
    consultarVendasNoPeriodo(requisitar, { de, ate, situacao: 'VALIDA', signal })
  ), [ate, de, requisitar]));
  return { consulta, periodo: { de, ate, rotulo } };
}

function Grafico({ dados, tema, barras = false, barrasCompactas = false, cor = marca.limeSuave }) {
  const [largura, definirLargura] = useState(0);
  const reduzir = useMovimentoReduzido();
  const [selecionado, selecionar] = useState(null);
  const maior = Math.max(0, ...dados.map(({ value }) => value));
  const escolhido = dados.find(({ label }) => label === selecionado);
  const area = largura - espaco.x6;
  const unidade = (area - espaco.x2) / dados.length;
  const larguraBarra = Math.min(unidade * 0.64, medida.lead);
  const base = {
    data: dados,
    width: area,
    height: barrasCompactas ? 66 : 112,
    noOfSections: 3,
    maxValue: Math.ceil(maior / 3) * 3 || 3,
    hideYAxisText: true,
    yAxisLabelWidth: 0,
    yAxisThickness: 0,
    xAxisThickness: 0,
    hideRules: barrasCompactas,
    rulesColor: tema.linha,
    disableScroll: true,
    isAnimated: !reduzir,
    animationDuration: movimento.duracao.entrada,
    xAxisLabelTextStyle: { ...tipo.nav, color: tema.tintaSuave },
  };

  return (
    <View onLayout={({ nativeEvent }) => definirLargura(nativeEvent.layout.width)} style={styles.grafico}>
      {area > 0 && (barras
        ? <BarChart {...base} initialSpacing={Math.max(espaco.x1, (unidade - larguraBarra) / 2)} endSpacing={espaco.x1}
            spacing={unidade - larguraBarra} barWidth={larguraBarra} roundedTop frontColor={cor}
            onPress={({ label }) => selecionar(label)} />
        : <LineChart {...base} curved={dados.length > 2} areaChart color={cor}
            initialSpacing={espaco.x2} endSpacing={espaco.x2}
            spacing={(area - 2 * espaco.x2) / Math.max(dados.length - 1, 1)}
            thickness={2} startFillColor={cor} endFillColor={cor} startOpacity={0.28} endOpacity={0.02}
            dataPointsColor={cor} dataPointsRadius={4}
            focusEnabled showStripOnFocus stripColor={tema.tintaMuitoFraca} onFocus={({ label }) => selecionar(label)} />)}
      <Text accessibilityLiveRegion="polite" style={[tipo.apoio, numero, { color: tema.tintaSuave }]}>
        {escolhido ? `${escolhido.rotuloCompleto ?? escolhido.label} · ${escolhido.descricao ?? textoMoeda(escolhido.value * 100)}`
          : dados.map((item) => `${item.label}: ${item.descricao ?? textoMoeda(item.value * 100)}`).join(' · ')}
      </Text>
    </View>
  );
}

function Secao({ tema, titulo, children }) {
  return (
    <View style={styles.secao}>
      <Text accessibilityRole="header" style={[tipo.secao, { color: tema.tinta }]}>{titulo}</Text>
      {children}
    </View>
  );
}

const formas = {
  PIX: ['Pix', marca.limeSuave],
  DINHEIRO: ['Dinheiro', marca.lavanda],
  CARTAO_DEBITO: ['Cartão de débito', temas.claro.azul[0]],
  CARTAO_CREDITO: ['Cartão de crédito', marca.pessego],
  OUTRA: ['Outra forma', marca.roxo],
  NAO_INFORMADA: ['Não informada', temas.escuro.tintaMuitoFraca],
};

function IndicadoresDetalhados({ registros, tema, metrica }) {
  const { requisitar } = useNegocio();
  const [formaSelecionada, selecionar] = useState(null);
  const consulta = useConsultaDeTela(useCallback((signal) => (
    detalharVendas(requisitar, registros, signal)
  ), [registros, requisitar]));

  return (
    <ConsultaV4 consulta={consulta} tema={tema}>{(vendas) => {
      if (metrica === 'recebido') {
        const valores = vendas.map((venda) => paraCentavos(venda.totalRecebido)).filter((valor) => valor != null);
        const total = valores.length ? valores.reduce((soma, valor) => soma + valor, 0) : null;
        return (
          <View>
            <Text maxFontSizeMultiplier={1.2} style={[total != null ? tipo.dinheiro : tipo.secao, { color: tema.tinta }]}>{textoMoeda(total)}</Text>
            <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>
              {valores.length} de {vendas.length} vendas no mês com valor recebido informado, em qualquer data.
            </Text>
          </View>
        );
      }

      const resumo = resumirItensEVendas(vendas);
      const pagamentos = [...resumo.pagamentos.entries()].map(([forma, value]) => ({
        value, forma, rotulo: formas[forma]?.[0] ?? 'Outra forma', color: formas[forma]?.[1] ?? marca.roxo,
      })).sort((a, b) => b.value - a.value);
      const maior = resumo.produtos[0]?.quantidade;
      return (
        <>
          <CartaoV4 tema={tema} style={[styles.interno, styles.cartaoCusto]}>
            <Text accessibilityRole="header" style={[tipo.secao, { color: marca.lavandaTexto }]}>Preço − custo · estimado</Text>
            <Text style={[tipo.secao, numero, { color: marca.lavandaTexto }]}>
              {resumo.itensComCusto ? textoMoeda(resumo.diferenca) : 'Não informado'}
            </Text>
            <Text style={[tipo.apoio, { color: marca.lavandaTexto }]}>
              {resumo.itensComCusto} de {resumo.itens} linhas de itens detalhados com preço e custo disponíveis.
            </Text>
          </CartaoV4>
          <Secao titulo="Mais vendidos" tema={tema}>
            {resumo.produtos.length ? (
              <CartaoV4 tema={tema} style={[styles.interno, styles.secao]}>
                {resumo.produtos.map(({ nome, quantidade }, indice) => (
                  <View key={indice} style={styles.itemRanking}>
                    <View style={styles.linha}>
                      <Text numberOfLines={2} style={[tipo.apoioForte, styles.flexivel, { color: tema.tinta }]}>{nome}</Text>
                      <Text style={[tipo.apoio, numero, { color: tema.tinta }]}>{(quantidade / 1000).toLocaleString('pt-BR')} un.</Text>
                    </View>
                    <View style={[styles.trilho, { backgroundColor: tema.elevada }]}>
                      <View style={[styles.trilho, { width: `${quantidade / maior * 100}%`, backgroundColor: fundosSemana[indice] }]} />
                    </View>
                  </View>
                ))}
              </CartaoV4>
            ) : <NotaV4 tema={tema}>O histórico deste mês ainda não tem itens detalhados.</NotaV4>}
          </Secao>
          {!!pagamentos.length && <Secao titulo="Como as vendas foram pagas" tema={tema}>
            <CartaoV4 tema={tema} style={[styles.interno, styles.linha, styles.formas]}>
              <PieChart data={pagamentos} donut radius={54} innerRadius={35} innerCircleColor={tema.superficie}
                onPress={(item) => selecionar(item.forma)} centerLabelComponent={() => (
                  <Text style={[tipo.apoioForte, { color: tema.tinta }]}>
                    {pagamentos.find((item) => item.forma === formaSelecionada)?.value ?? vendas.length}
                  </Text>
                )} />
              <View style={[styles.flexivel, styles.legenda]}>
                {pagamentos.map(({ forma, rotulo, value, color }) => (
                  <Pressable key={forma} accessibilityRole="button" accessibilityState={{ selected: formaSelecionada === forma }}
                    onPress={() => selecionar(formaSelecionada === forma ? null : forma)} style={[styles.linha, styles.forma]}>
                    <View style={[styles.ponto, { backgroundColor: color }]} />
                    <Text style={[tipo.apoio, styles.flexivel, { color: tema.tinta }]}>{rotulo}</Text>
                    <Text style={[tipo.apoioForte, { color: tema.tinta }]}>{value}</Text>
                  </Pressable>
                ))}
              </View>
            </CartaoV4>
            <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Forma de pagamento informada no registro da venda.</Text>
          </Secao>}
        </>
      );
    }}</ConsultaV4>
  );
}

export default function Analises() {
  const tema = temas.escuro;
  const [metrica, definirMetrica] = useState('vendido');
  const { consulta, periodo } = useMesDeVendas(0);

  return (
    <TelaV4 titulo="Análises" escura direita={
      <BotaoIcone nome="download" rotulo="Exportar relatório" tema={tema} onPress={() => router.push('/exportar')} />
    }>
      <OpcoesV4 tema={tema} valor={metrica} onChange={definirMetrica} opcoes={metricas} grupo="Indicador" />
      <ConsultaV4 consulta={consulta} tema={tema}>{({ registros }) => {
        const semanas = faturamentoPorSemana(registros, periodo);
        const vendido = totalVendas(registros);
        const dias = new Array(24).fill(0);
        for (const venda of registros) {
          if (!venda.horaOcorrencia) continue;
          const hora = Number(venda.horaOcorrencia.slice(0, 2));
          if (Number.isInteger(hora) && hora >= 0 && hora <= 23) dias[hora] += 1;
        }
        const porTurno = Array.from({ length: 6 }, (_, indice) => {
          const hora = indice * 4;
          const valor = dias.slice(hora, hora + 4).reduce((total, dia) => total + dia, 0);
          return { value: valor, label: `${hora}h`, rotuloCompleto: `${hora}h–${hora + 4}h`, descricao: `${valor} vendas` };
        });
        return (
          <>
            <View>
              <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{metrica === 'vendido' ? 'Vendido' : 'Recebido informado'} · {periodo.rotulo}</Text>
              {metrica === 'vendido'
                ? <Text maxFontSizeMultiplier={1.2} style={[tipo.dinheiro, { color: tema.tinta }]}>{textoMoeda(vendido)}</Text>
                : <IndicadoresDetalhados registros={registros} tema={tema} metrica={metrica} />}
            </View>
            {metrica === 'vendido' && registros.length > 0 && (
              <Grafico tema={tema} dados={[...semanas].reverse().map((semana) => ({
                label: semana.de.slice(-2), rotuloCompleto: rotuloDia(semana.de), value: semana.valor / 100,
              }))} />
            )}
            <CartaoV4 tema={tema}>
              <LinhaV4 tema={tema} rotulo="Vendas registradas" valor={String(registros.length)} icone="list"
                onPress={() => router.push({ pathname: '/historico', params: { de: periodo.de, ate: periodo.ate } })} />
              <LinhaV4 tema={tema} divisoria rotulo="Ticket médio" icone="sell"
                valor={registros.length ? textoMoeda(Math.round(vendido / registros.length)) : '—'} />
            </CartaoV4>
            <CartaoV4 tema={tema}>
              <LinhaV4 tema={tema} rotulo="Faturamento por semana" icone="cal" onPress={() => router.push('/analises/semanas')} />
              <LinhaV4 tema={tema} divisoria rotulo="Pergunte ao Thiago" icone="spark" onPress={() => router.push('/assistente')} />
            </CartaoV4>
            <Secao tema={tema} titulo="Horários de pico">
              {dias.some(Boolean) ? <CartaoV4 tema={tema} style={styles.interno}><Grafico tema={tema} dados={porTurno} barras /></CartaoV4>
                : <NotaV4 tema={tema}>Nenhuma venda com horário informado neste período.</NotaV4>}
            </Secao>
            {metrica === 'vendido' && registros.length > 0 && (
              <IndicadoresDetalhados registros={registros} tema={tema} metrica={metrica} />
            )}
            <NotaV4 tema={tema}>
              Indicadores calculados com o histórico disponível. Vendas sem horário ficam fora do gráfico de horários.
            </NotaV4>
          </>
        );
      }}</ConsultaV4>
    </TelaV4>
  );
}

const fundosSemana = [marca.limeSuave, marca.lavanda, marca.roxo, temas.claro.azul[0], marca.pessego];

function Semana({ semana, indice, aberta, onPress }) {
  const reduzir = useMovimentoReduzido();
  const [entrada] = useState(() => new Animated.Value(0));
  const fundo = fundosSemana[indice % fundosSemana.length];
  const cores = fundo === marca.roxo ? temas.escuro : temas.claro;
  const periodo = semana.de === semana.ate ? rotuloDia(semana.de) : `${rotuloDia(semana.de)} – ${rotuloDia(semana.ate)}`;
  const melhorDia = semana.dias.reduce((melhor, dia) => dia.valor > melhor.valor ? dia : melhor);

  useEffect(() => {
    if (reduzir) {
      entrada.setValue(1);
      return undefined;
    }
    entrada.setValue(0);
    const animacao = Animated.timing(entrada, {
      toValue: 1, duration: movimento.duracao.entrada, delay: indice * movimento.escalonamento,
      easing: Easing.bezier(...movimento.saida), useNativeDriver: true,
    });
    animacao.start();
    return () => animacao.stop();
  }, [entrada, indice, reduzir]);

  return (
    <Animated.View style={[styles.semana, indice > 0 && styles.sobreposta, { backgroundColor: fundo, opacity: reduzir ? 1 : entrada,
      transform: [{ translateY: reduzir ? 0 : entrada.interpolate({
        inputRange: [0, 1], outputRange: [movimento.entradaDeslocamento * 2, 0],
      }) }],
    }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: aberta }} onPress={onPress} style={styles.resumoSemana}>
        <View style={styles.linha}>
          <Text style={[tipo.apoioForte, styles.flexivel, { color: cores.tinta }]}>{periodo}</Text>
          <Icone nome={aberta ? 'minus' : 'plus'} cor={cores.tinta} />
        </View>
        <View style={styles.linha}>
          <Text maxFontSizeMultiplier={1.3} style={[tipo.titulo, numero, styles.flexivel, { color: cores.tinta }]}>{textoMoeda(semana.valor)}</Text>
          <Text style={[tipo.apoio, { color: cores.tinta }]}>{semana.quantidade} {semana.quantidade === 1 ? 'venda' : 'vendas'}</Text>
        </View>
      </Pressable>
      {aberta && <View style={styles.detalheSemana}>
        <Grafico tema={cores} barras barrasCompactas cor={fundo === marca.roxo ? marca.lavanda : marca.lavandaTexto}
          dados={semana.dias.map(({ dia, valor }) => ({ label: dia.slice(-2), rotuloCompleto: rotuloDia(dia), value: valor / 100 }))} />
        {melhorDia.valor > 0 && <Text style={[tipo.apoioForte, { color: cores.tinta }]}>
          Melhor dia · {rotuloDia(melhorDia.dia)} · {textoMoeda(melhorDia.valor)}
        </Text>}
        <Pressable accessibilityRole="button" style={styles.link}
          onPress={() => router.push({ pathname: '/historico', params: { de: semana.de, ate: semana.ate } })}>
          <Text style={[tipo.apoioForte, { color: cores.tinta }]}>Ver vendas da semana</Text>
          <Icone nome="chev" cor={cores.tinta} />
        </Pressable>
      </View>}
    </Animated.View>
  );
}

export function Semanas() {
  const tema = useTema();
  const [mes, definirMes] = useState(0);
  const [aberta, definirAberta] = useState(null);
  const { consulta, periodo } = useMesDeVendas(mes);
  function mudarMes(passo) {
    definirAberta(null);
    definirMes((atual) => atual + passo);
  }

  return (
    <TelaV4>
      <View>
        <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Faturamento</Text>
        <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>Por semana</Text>
      </View>
      <View style={styles.linha}>
        <BotaoIcone nome="back" rotulo="Mês anterior" tema={tema} onPress={() => mudarMes(-1)} />
        <Text style={[tipo.corpoForte, styles.flexivel, styles.mes, { color: tema.tinta }]}>
          {periodo.rotulo[0].toLocaleUpperCase('pt-BR') + periodo.rotulo.slice(1)}
        </Text>
        {mes < 0 ? <BotaoIcone nome="chev" rotulo="Próximo mês" tema={tema} onPress={() => mudarMes(1)} />
          : <View style={{ width: medida.botaoIcone }} />}
      </View>
      <ConsultaV4 consulta={consulta} tema={tema}>{({ registros }) => (
        <>
          <Text style={[tipo.corpo, { color: tema.tinta }]}>
            <Text style={tipo.corpoForte}>{textoMoeda(totalVendas(registros))}</Text> vendidos no período
          </Text>
          <View>
            {faturamentoPorSemana(registros, periodo).map((semana, indice) => {
              const expandida = aberta === null ? indice === 0 : aberta === semana.de;
              return <Semana key={semana.de} semana={semana} indice={indice} aberta={expandida}
                onPress={() => definirAberta(expandida ? '' : semana.de)} />;
            })}
          </View>
        </>
      )}</ConsultaV4>
    </TelaV4>
  );
}

const styles = StyleSheet.create({
  secao: { gap: espaco.x3 },
  grafico: { gap: espaco.x2 },
  interno: { padding: espaco.x4 },
  cartaoCusto: { backgroundColor: marca.lavanda, gap: espaco.x1 },
  itemRanking: { gap: espaco.x2 },
  trilho: { height: espaco.x1, borderRadius: raio.pilula },
  formas: { flexWrap: 'wrap', gap: espaco.x4 },
  legenda: { minWidth: 126 },
  forma: { minHeight: medida.alvoMinimo },
  ponto: { width: espaco.x2, height: espaco.x2, borderRadius: raio.pilula },
  semana: { borderRadius: raio.r28, overflow: 'hidden', paddingBottom: espaco.x3 },
  sobreposta: { marginTop: -espaco.x3 },
  resumoSemana: { padding: espaco.x4, gap: espaco.x2 },
  detalheSemana: { paddingHorizontal: espaco.x4, gap: espaco.x2 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  flexivel: { flex: 1, minWidth: 0 },
  mes: { textAlign: 'center' },
  link: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, minHeight: medida.alvoMinimo },
});
