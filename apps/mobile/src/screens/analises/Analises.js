import { useCallback, useState } from 'react';
import { router } from 'expo-router';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts';
import { espaco, grade, marca, medida, movimento, numero, raio, temas, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useSessao } from '../../auth/ProvedorSessao';
import { TituloSecao, ValorDinheiro } from '../../components/Blocos';
import { Selo } from '../../components/Controles';
import { Entrada } from '../../components/Movimento';
import { BotaoIcone, CartaoV4, ConsultaV4, FolhaV4, LinhaV4, NotaV4, OpcoesV4, TelaV4 } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
import { useConsultaDeTela } from '../../hooks/useConsultaDeTela';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { consultarVendasNoPeriodo, dataDoNegocio, detalharVendas, faturamentoPorSemana, mesDoRelatorio,
  resumirItensEVendas, rotuloDia, textoMoeda, totalVendas } from '../../services/relatorios';
import { paraCentavos } from '../../utils/dinheiro';
import { Icone } from '../acesso/componentes';

const metricas = [{ id: 'vendido', rotulo: 'Vendido' }, { id: 'recebido', rotulo: 'Recebido' }];
// Medidas de ilustração dos gráficos (proporções do design de Análises/Semanas).
const GRAFICO = { altura: medida.linha * 2 + espaco.x4, compacto: medida.linha + espaco.x0_5, rosca: 54, miolo: 35, legenda: medida.linha * 2 };
const diaSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' });

function useMesDeVendas(deslocamento) {
  const { conta } = useSessao();
  const { requisitar } = useNegocio();
  const hoje = dataDoNegocio(conta?.fusoHorario);
  const { de, ate, rotulo } = mesDoRelatorio(hoje, deslocamento);
  const consulta = useConsultaDeTela(useCallback((signal) => (
    consultarVendasNoPeriodo(requisitar, { de, ate, situacao: 'VALIDA', incluirItens: true, signal })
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
    height: barrasCompactas ? GRAFICO.compacto : GRAFICO.altura,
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
            disablePress={Platform.OS === 'web'}
            onPress={({ label }) => selecionar(label)} />
        : <LineChart {...base} curved={dados.length > 2} areaChart color={cor}
            initialSpacing={espaco.x2} endSpacing={espaco.x2}
            spacing={(area - 2 * espaco.x2) / Math.max(dados.length - 1, 1)}
            thickness={2} startFillColor={cor} endFillColor={cor} startOpacity={0.28} endOpacity={0.02}
            dataPointsColor={cor} dataPointsRadius={4}
            focusEnabled={Platform.OS !== 'web'} showStripOnFocus stripColor={tema.tintaMuitoFraca}
            onFocus={Platform.OS === 'web' ? undefined : ({ label }) => selecionar(label)} />)}
      <Text accessibilityLiveRegion="polite" style={[tipo.apoio, numero, { color: tema.tintaSuave }]}>
        {escolhido ? `${escolhido.rotuloCompleto ?? escolhido.label} · ${escolhido.descricao ?? textoMoeda(escolhido.value * 100)}`
          : dados.map((item) => `${item.label}: ${item.descricao ?? textoMoeda(item.value * 100)}`).join(' · ')}
      </Text>
    </View>
  );
}

function Secao({ tema, titulo, subtitulo, children }) {
  return (
    <View>
      <TituloSecao tema={tema} titulo={titulo} subtitulo={subtitulo} />
      <View style={styles.secao}>{children}</View>
    </View>
  );
}

/** Card de métrica (Análises): ícone em quadrado colorido, valor e rótulo. */
function CardMetrica({ tema, icone, cor, valor, rotulo, onPress }) {
  const conteudo = (
    <>
      <View style={[styles.iconeMetrica, { backgroundColor: cor }]}><Icone nome={icone} cor={marca.forest} /></View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[tipo.secao, numero, { color: tema.tinta }]}>{valor}</Text>
      <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaFraca }]}>{rotulo}</Text>
    </>
  );
  return onPress ? (
    <Tocavel accessibilityRole="button" accessibilityLabel={`${valor} ${rotulo}`} onPress={onPress}
      style={[styles.metrica, { backgroundColor: tema.superficie }]}>{conteudo}</Tocavel>
  ) : <View accessible accessibilityLabel={`${valor} ${rotulo}`} style={[styles.metrica, { backgroundColor: tema.superficie }]}>{conteudo}</View>;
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
    metrica === 'recebido' ? detalharVendas(requisitar, registros, signal) : registros
  ), [metrica, registros, requisitar]));

  return (
    <ConsultaV4 consulta={consulta} tema={tema}>{(vendas) => {
      if (metrica === 'recebido') {
        const valores = vendas.map((venda) => paraCentavos(venda.totalRecebido)).filter((valor) => valor != null);
        const total = valores.length ? valores.reduce((soma, valor) => soma + valor, 0) : null;
        return (
          <View>
            <ValorDinheiro centavos={total} cor={tema.tinta} corCentavos={tema.tintaMuitoFraca} />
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
            <Text accessibilityRole="header" style={[tipo.apoioForte, { color: marca.lavandaTexto }]}>Preço − custo · estimado</Text>
            <Text style={[tipo.titulo, numero, { color: marca.lavandaTexto }]}>
              {resumo.itensComCusto ? textoMoeda(resumo.diferenca) : 'Não informado'}
            </Text>
            <Text style={[tipo.apoio, { color: marca.lavandaTexto }]}>
              Em {resumo.itensComCusto} de {resumo.itens} linhas de itens com custo informado. Não inclui despesas, então não é lucro.
            </Text>
          </CartaoV4>
          <Secao titulo="Mais vendidos" tema={tema}>
            {resumo.produtos.length ? (
              <View style={styles.ranking}>
                {resumo.produtos.map(({ nome, quantidade }, indice) => (
                  <View key={indice} style={styles.itemRanking}>
                    <View style={styles.linha}>
                      <Text numberOfLines={2} style={[tipo.corpo, styles.flexivel, { color: tema.tinta }]}>{nome}</Text>
                      <Text style={[tipo.corpoForte, numero, { color: tema.tinta }]}>{(quantidade / 1000).toLocaleString('pt-BR')} un.</Text>
                    </View>
                    <View style={[styles.trilho, { backgroundColor: tema.superficie }]}>
                      <View style={[styles.trilho, { width: `${quantidade / maior * 100}%`, backgroundColor: fundosSemana[indice] }]} />
                    </View>
                  </View>
                ))}
              </View>
            ) : <NotaV4 tema={tema}>O histórico deste mês ainda não tem itens detalhados.</NotaV4>}
          </Secao>
          {!!pagamentos.length && <Secao titulo="Como as vendas foram pagas" tema={tema}>
            <CartaoV4 tema={tema} style={[styles.interno, styles.linha, styles.formas]}>
              <PieChart data={pagamentos} donut radius={GRAFICO.rosca} innerRadius={GRAFICO.miolo} innerCircleColor={tema.superficie}
                onPress={(item) => selecionar(item.forma)} centerLabelComponent={() => (
                  <Text style={[tipo.apoioForte, { color: tema.tinta }]}>
                    {pagamentos.find((item) => item.forma === formaSelecionada)?.value ?? vendas.length}
                  </Text>
                )} />
              <View style={[styles.flexivel, styles.legenda]}>
                {pagamentos.map(({ forma, rotulo, value, color }) => (
                  <Tocavel key={forma} accessibilityRole="button" accessibilityState={{ selected: formaSelecionada === forma }} haptico
                    onPress={() => selecionar(formaSelecionada === forma ? null : forma)} style={[styles.linha, styles.forma]}>
                    <View style={[styles.ponto, { backgroundColor: color }]} />
                    <Text style={[tipo.apoio, styles.flexivel, { color: tema.tinta }]}>{rotulo}</Text>
                    <Text style={[tipo.apoioForte, numero, { color: tema.tinta }]}>{value}</Text>
                  </Tocavel>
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
      <OpcoesV4 tema={tema} valor={metrica} onChange={definirMetrica} opcoes={metricas} grupo="Indicador" quebrar />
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
            <Entrada>
              <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{metrica === 'vendido' ? 'Vendido' : 'Recebido informado'} em {periodo.rotulo}</Text>
              {metrica === 'vendido'
                ? <ValorDinheiro centavos={vendido} cor={tema.tinta} corCentavos={tema.tintaMuitoFraca} />
                : <IndicadoresDetalhados registros={registros} tema={tema} metrica={metrica} />}
            </Entrada>
            {metrica === 'vendido' && registros.length > 0 && (
              <Grafico tema={tema} dados={[...semanas].reverse().map((semana) => ({
                label: semana.de.slice(-2), rotuloCompleto: rotuloDia(semana.de), value: semana.valor / 100,
              }))} />
            )}
            <Entrada indice={1} style={styles.metricas}>
              <CardMetrica tema={tema} icone="phone" cor={marca.limeSuave} valor={String(registros.length)}
                rotulo={registros.length === 1 ? 'venda' : 'vendas'}
                onPress={() => router.push({ pathname: '/historico', params: { de: periodo.de, ate: periodo.ate } })} />
              <CardMetrica tema={tema} icone="card" cor={marca.lavanda} rotulo="ticket médio"
                valor={registros.length ? textoMoeda(Math.round(vendido / registros.length)) : '—'} />
            </Entrada>
            <CartaoV4 tema={tema} indice={2}>
              <LinhaV4 tema={tema} rotulo="Faturamento por semana" icone="cal" iconeSolto rotuloForte onPress={() => router.push('/analises/semanas')} />
            </CartaoV4>
            <Entrada indice={3}>
              <Tocavel accessibilityRole="button" accessibilityLabel="Pergunte ao Thiago" onPress={() => router.push('/assistente')}
                style={[styles.thiago, { backgroundColor: marca.roxo, borderColor: marca.roxo }]}>
                <View style={[styles.iconeThiago, { backgroundColor: marca.lavandaTexto }]}>
                  <Icone nome="spark" cor={temas.escuro.tinta} traco={medida.traco.produto} />
                </View>
                <View style={styles.flexivel}>
                  <Text style={[tipo.corpoForte, { color: temas.escuro.tinta }]}>Pergunte ao Thiago</Text>
                  <Text numberOfLines={1} style={[tipo.apoio, { color: temas.escuro.tintaSuave }]}>“Por que vendi menos este mês?”</Text>
                </View>
                <Icone nome="chev" cor={temas.escuro.tintaSuave} tamanho={medida.icone.pequeno} />
              </Tocavel>
            </Entrada>
            <Secao tema={tema} titulo="Horários de pico" subtitulo="Vendas por faixa de horário · vendas sem horário não entram">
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

function variacao(semana, anterior, emAndamento, primeiraDoMes) {
  if (emAndamento) return 'Em andamento';
  if (anterior && anterior.valor > 0) {
    const percentual = Math.round(((semana.valor - anterior.valor) / anterior.valor) * 100);
    return `${percentual > 0 ? '+' : percentual < 0 ? '−' : ''}${Math.abs(percentual)}% vs. anterior`;
  }
  return primeiraDoMes ? 'Início do mês' : null;
}

function Semana({ semana, anterior, indice, aberta, onPress, emAndamento, primeiraDoMes }) {
  const fundo = fundosSemana[indice % fundosSemana.length];
  const cores = fundo === marca.roxo ? temas.escuro : temas.claro;
  const periodo = semana.de === semana.ate ? rotuloDia(semana.de) : `${rotuloDia(semana.de)} – ${rotuloDia(semana.ate)}`;
  const melhorDia = semana.dias.reduce((melhor, dia) => dia.valor > melhor.valor ? dia : melhor);
  const selo = variacao(semana, anterior, emAndamento, primeiraDoMes);

  return (
    <Entrada indice={indice} style={[styles.semana, indice > 0 && styles.sobreposta, { backgroundColor: fundo, zIndex: indice }]}>
      <Tocavel accessibilityRole="button" accessibilityState={{ expanded: aberta }} escala={false} haptico onPress={onPress}
        accessibilityLabel={`Semana ${periodo}, ${textoMoeda(semana.valor)}, ${semana.quantidade} vendas${selo ? `, ${selo}` : ''}`}
        style={styles.resumoSemana}>
        <View style={styles.linha}>
          <Text style={[tipo.apoioForte, styles.flexivel, styles.maiusculas, { color: cores.tinta }]}>{periodo}</Text>
          {selo ? <Selo texto={selo} cor={[cores.preenchimento, cores.tinta]} /> : null}
        </View>
        <View style={[styles.linha, styles.base]}>
          <ValorDinheiro centavos={semana.valor} cor={cores.tinta} corCentavos={cores.tintaFraca} tamanho="secao"
            style={[tipo.titulo, styles.flexivel]} />
          <Text style={[tipo.apoio, { color: cores.tintaSuave }]}>{semana.quantidade} {semana.quantidade === 1 ? 'venda' : 'vendas'}</Text>
        </View>
      </Tocavel>
      {aberta && <View style={styles.detalheSemana}>
        <Grafico tema={cores} barras barrasCompactas cor={fundo === marca.roxo ? marca.lavanda : marca.lavandaTexto}
          dados={semana.dias.map(({ dia, valor }) => ({ label: diaSemana.format(new Date(`${dia}T12:00:00Z`))[0].toUpperCase(), rotuloCompleto: rotuloDia(dia), value: valor / 100 }))} />
        {melhorDia.valor > 0 && <Text style={[tipo.corpo, { color: cores.tinta }]}>
          Melhor dia: {diaSemana.format(new Date(`${melhorDia.dia}T12:00:00Z`)).replace('-feira', '')}, {textoMoeda(melhorDia.valor)}
        </Text>}
        <Tocavel accessibilityRole="button" style={styles.link} escala={false}
          onPress={() => router.push({ pathname: '/historico', params: { de: semana.de, ate: semana.ate } })}>
          <Text style={[tipo.apoioForte, { color: cores.tinta }]}>Ver vendas da semana</Text>
          <Icone nome="chev" cor={cores.tinta} tamanho={medida.icone.pequeno} />
        </Tocavel>
      </View>}
    </Entrada>
  );
}

export function Semanas() {
  const tema = useTema();
  const [mes, definirMes] = useState(0);
  const [aberta, definirAberta] = useState(null);
  const [escolhendo, definirEscolhendo] = useState(false);
  const { conta } = useSessao();
  const hoje = dataDoNegocio(conta?.fusoHorario);
  const meses = Array.from({ length: 12 }, (_, indice) => ({ id: -indice, rotulo: mesDoRelatorio(hoje, -indice).rotulo }));
  const { consulta, periodo } = useMesDeVendas(mes);
  function escolherMes(deslocamento) {
    definirAberta(null);
    definirMes(deslocamento);
    definirEscolhendo(false);
  }
  const rotuloMes = periodo.rotulo[0].toLocaleUpperCase('pt-BR') + periodo.rotulo.slice(1).replace(' de ', ' ');

  return (
    <TelaV4 tituloGrande="Por semana" antesDoTitulo="Faturamento" direita={(
      <Tocavel accessibilityRole="button" accessibilityLabel={`Mês: ${rotuloMes}. Trocar`} haptico onPress={() => definirEscolhendo(true)}
        style={[styles.pilulaMes, { backgroundColor: tema.superficie }]}>
        <Text numberOfLines={1} style={[tipo.apoioForte, { color: tema.tinta }]}>{rotuloMes}</Text>
        <Icone nome="down" cor={tema.tinta} tamanho={medida.icone.pequeno} traco={medida.traco.botao} />
      </Tocavel>
    )} alinhamento="esquerda">
      <ConsultaV4 consulta={consulta} tema={tema}>{({ registros }) => {
        const semanas = faturamentoPorSemana(registros, periodo);
        return (
          <>
            <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>
              <Text style={[tipo.apoioForte, numero, { color: tema.tinta }]}>{textoMoeda(totalVendas(registros))}</Text>
              {mes === 0 ? ` vendidos em ${periodo.rotulo.split(' ')[0]} até agora` : ` vendidos em ${periodo.rotulo.split(' ')[0]}`}
            </Text>
            <View>
              {semanas.map((semana, indice) => {
                const expandida = aberta === null ? indice === 1 || semanas.length === 1 : aberta === semana.de;
                return <Semana key={semana.de} semana={semana} anterior={semanas[indice + 1]} indice={indice} aberta={expandida}
                  emAndamento={mes === 0 && semana.ate >= hoje} primeiraDoMes={indice === semanas.length - 1}
                  onPress={() => definirAberta(expandida ? '' : semana.de)} />;
              })}
            </View>
          </>
        );
      }}</ConsultaV4>
      <FolhaV4 visivel={escolhendo} onFechar={() => definirEscolhendo(false)} titulo="Escolher mês">
        <OpcoesV4 tema={tema} grupo="Mês" quebrar valor={mes} onChange={escolherMes}
          opcoes={meses.map(({ id, rotulo }) => ({ id, rotulo: rotulo[0].toLocaleUpperCase('pt-BR') + rotulo.slice(1) }))} />
      </FolhaV4>
    </TelaV4>
  );
}

const styles = StyleSheet.create({
  secao: { gap: espaco.x3 },
  metricas: { flexDirection: 'row', gap: grade.gutter },
  metrica: { flex: 1, minWidth: 0, minHeight: medida.linha * 2 + espaco.x1, borderRadius: raio.r28, padding: espaco.x4, gap: espaco.x1 },
  iconeMetrica: { width: medida.avatarGrande, height: medida.avatarGrande, borderRadius: raio.r20, alignItems: 'center', justifyContent: 'center', marginBottom: espaco.x2 },
  thiago: {
    borderRadius: raio.r28, borderWidth: StyleSheet.hairlineWidth, padding: espaco.x4,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x3,
  },
  iconeThiago: { width: medida.lead, height: medida.lead, borderRadius: raio.r12, alignItems: 'center', justifyContent: 'center' },
  ranking: { gap: espaco.x4 },
  pilulaMes: {
    minHeight: medida.pilulaPequena, borderRadius: medida.pilulaPequena / 2, paddingHorizontal: medida.pilulaPadding,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x2,
  },
  maiusculas: { textTransform: 'uppercase' },
  base: { alignItems: 'flex-end' },
  grafico: { gap: espaco.x2 },
  interno: { padding: espaco.x4, borderRadius: raio.r28 },
  cartaoCusto: { backgroundColor: marca.lavanda, gap: espaco.x1 },
  itemRanking: { gap: espaco.x2 },
  trilho: { height: espaco.x2, borderRadius: espaco.x1 },
  formas: { flexWrap: 'wrap', gap: espaco.x4 },
  legenda: { minWidth: GRAFICO.legenda },
  forma: { minHeight: medida.alvoMinimo },
  ponto: { width: espaco.x2, height: espaco.x2, borderRadius: raio.pilula },
  semana: { borderRadius: raio.r28, overflow: 'hidden', paddingBottom: espaco.x6 },
  sobreposta: { marginTop: -espaco.x6 },
  resumoSemana: { padding: espaco.x4, gap: espaco.x2 },
  detalheSemana: { paddingHorizontal: espaco.x4, gap: espaco.x3 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  flexivel: { flex: 1, minWidth: 0 },
  link: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, minHeight: medida.alvoMinimo },
});
