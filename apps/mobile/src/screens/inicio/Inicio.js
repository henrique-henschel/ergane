import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { espaco, grade, marca, medida, raio, temas, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useSessao } from '../../auth/ProvedorSessao';
import BarraNavegacao from '../../components/BarraNavegacao';
import { Esqueleto, ValorDinheiro } from '../../components/Blocos';
import { Entrada } from '../../components/Movimento';
import { BotaoIcone } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
import { useConsultaDeTela } from '../../hooks/useConsultaDeTela';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { criarApiAjustes } from '../../services/ajustes';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';
import { Icone } from '../acesso/componentes';

const atalhos = [
  { rotulo: 'Vender', icone: 'plus', rota: '/vender', principal: true },
  { rotulo: 'Receber', icone: 'receive', rota: '/a-receber' },
  { rotulo: 'Pedidos', icone: 'order', rota: '/encomendas' },
  { rotulo: 'Mais', icone: 'more', rota: '/gestao' },
];

const pagamentos = {
  DINHEIRO: ['Dinheiro', 'cash', 'sucesso'],
  PIX: ['Pix', 'pix', 'info'],
  CARTAO_DEBITO: ['Débito', 'card', 'azul'],
  CARTAO_CREDITO: ['Crédito', 'card', 'azul'],
  OUTRA: ['Outra forma', 'cash', 'neutro'],
};

const qtd = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const raioMeta = grade.gutter / 2 + StyleSheet.hairlineWidth;
const perimetroMeta = 2 * Math.PI * raioMeta;

function Cabecalho({ tema }) {
  return (
    <View style={styles.cabecalho}>
      <Text accessibilityRole="header" numberOfLines={1}
        style={[tipo.titulo, styles.flexivel, { color: tema.tinta }]}>
        Início
      </Text>
      <Tocavel accessibilityRole="button" accessibilityLabel="Abrir Thiago, assistente de IA" haptico
        onPress={() => router.push('/assistente')} style={[styles.pilulaIa, { backgroundColor: marca.roxo }]}>
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}
          accessible={Platform.OS === 'web' ? undefined : false} aria-hidden="true">
          <Defs>
            <LinearGradient id="inicio-ia" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={marca.lavandaTexto} stopOpacity={0.55} />
            <Stop offset="1" stopColor={marca.roxo} stopOpacity={0.82} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#inicio-ia)" />
        </Svg>
        <Icone nome="spark" cor={temas.escuro.tinta} tamanho={medida.icone.botao} traco={medida.traco.produto} />
        <Text numberOfLines={1} maxFontSizeMultiplier={1.3}
          style={[tipo.apoioForte, { color: temas.escuro.tinta }]}>
          Thiago
        </Text>
      </Tocavel>
      <BotaoIcone nome="bell" rotulo="Avisos" tema={tema} onPress={() => router.push('/alertas')} />
    </View>
  );
}

function AnelMeta({ percentual, tema }) {
  const centro = medida.nav.icone / 2 + StyleSheet.hairlineWidth;
  const dimensao = centro * 2;
  const preenchimento = Math.min(percentual, 100) / 100;
  return (
    <Svg width={dimensao} height={dimensao}
      accessible={Platform.OS === 'web' ? undefined : false} aria-hidden="true">
      <Circle cx={centro} cy={centro} r={raioMeta} stroke={tema.linha} strokeWidth={espaco.x1 - 1} fill="none" />
      {preenchimento > 0 && <Circle cx={centro} cy={centro} r={raioMeta}
        stroke={tema.link} strokeWidth={espaco.x1 - 1} fill="none" strokeLinecap="round"
        strokeDasharray={[perimetroMeta, perimetroMeta]} strokeDashoffset={perimetroMeta * (1 - preenchimento)}
        rotation={-90} originX={centro} originY={centro} />}
    </Svg>
  );
}

function Resumo({ tema, meta, carregando, negocio }) {
  const [mostrar, definirMostrar] = useState(true);
  const realizado = paraCentavos(meta?.valorRealizado);
  const alvo = paraCentavos(meta?.valorAlvo);
  const percentual = realizado !== null && alvo > 0 ? Math.floor(realizado * 100 / alvo) : null;

  return (
    <View style={[styles.resumo, { backgroundColor: tema.superficie }]}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}
        accessible={Platform.OS === 'web' ? undefined : false} aria-hidden="true" pointerEvents="none">
        <Defs>
          <RadialGradient id="inicio-resumo-lavanda" cx="92%" cy="14%" rx="64%" ry="92%">
            <Stop offset="0" stopColor={tema.info[0]} />
            <Stop offset="1" stopColor={tema.info[0]} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="inicio-resumo-verde" cx="61%" cy="102%" rx="49%" ry="67%">
            <Stop offset="0" stopColor={tema.sucesso[0]} />
            <Stop offset="1" stopColor={tema.sucesso[0]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#inicio-resumo-lavanda)" />
        <Rect width="100%" height="100%" fill="url(#inicio-resumo-verde)" />
      </Svg>
      <View style={styles.linha}>
        <Tocavel accessibilityRole="button" accessibilityLabel={`Vendido hoje em ${negocio ?? 'seu negócio'}. Trocar de negócio`}
          onPress={() => router.push('/trocar-negocio')} escala={false} style={[styles.linha, styles.flexivel]}>
          <Text numberOfLines={1} style={[tipo.apoio, styles.encolher, { color: tema.tintaSuave }]}>
            Hoje · {negocio ?? 'Vendido'}
          </Text>
          <Icone nome="down" cor={tema.tintaSuave} tamanho={medida.icone.pequeno} />
        </Tocavel>
        <Tocavel accessibilityRole="button" accessibilityLabel={mostrar ? 'Ocultar valores' : 'Mostrar valores'}
          accessibilityState={{ checked: !mostrar }} haptico onPress={() => definirMostrar(!mostrar)}
          style={styles.ocultar}>
          <Icone nome={mostrar ? 'eye' : 'eyeOff'} cor={tema.tintaSuave} />
        </Tocavel>
      </View>
      {carregando && realizado === null ? (
        <Esqueleto altura={tipo.dinheiro.lineHeight} largura="60%" arredondado={raio.r12} style={styles.carregandoTotal} />
      ) : (
        <ValorDinheiro centavos={realizado} oculto={!mostrar} corCentavos={tema.tintaFraca} style={styles.valorResumo} />
      )}
      <View style={[styles.linha, styles.rodapeResumo]}>
        <Tocavel accessibilityRole="button" onPress={() => router.push('/analises/semanas')}
          style={[styles.pilulaSemana, { borderColor: tema.tintaMuitoFraca }]}>
          <Icone nome="cal" cor={tema.tinta} tamanho={medida.icone.pequeno} traco={medida.traco.botao} />
          <Text style={[tipo.apoioForte, { color: tema.tinta }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            Por semana
          </Text>
        </Tocavel>
        {mostrar && percentual !== null && (
          <View style={styles.meta} accessible accessibilityLabel={`Meta do dia: ${percentual}%`}>
            <AnelMeta percentual={percentual} tema={tema} />
            <Text style={[tipo.apoioForte, { color: tema.tinta }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              Meta {percentual}%
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

function Atalhos({ tema }) {
  return (
    <View style={styles.atalhos}>
      {atalhos.map(({ rotulo, icone, rota, principal }, indice) => (
        <Entrada key={rota} indice={indice + 1} style={styles.atalho}>
        <Tocavel accessibilityRole="button" accessibilityLabel={rotulo} haptico
          onPress={() => router.push(rota)} style={styles.atalhoToque}>
          <View style={[styles.iconeAtalho, { backgroundColor: principal ? tema.destaque : tema.superficie }]}>
            <Icone nome={icone} cor={principal ? tema.destaqueTexto : tema.tinta} />
          </View>
          <Text style={[tipo.apoioForte, { color: tema.tinta, textAlign: 'center' }]}
            numberOfLines={1} maxFontSizeMultiplier={1.3}>{rotulo}</Text>
        </Tocavel>
        </Entrada>
      ))}
    </View>
  );
}

function VendaRecente({ venda, tema }) {
  const [pagamento, icone, semantica] = pagamentos[venda.formaPagamentoInformada] ?? ['Venda registrada', 'order', 'neutro'];
  const [fundo, tinta] = tema[semantica];
  const produtos = (venda.itens ?? []).map((item) => [
    item.quantidade == null ? null : qtd.format(item.quantidade), item.nome, item.diferenciador,
  ].filter(Boolean).join(' '));
  const horario = venda.horaOcorrencia?.slice(0, 5);
  const valor = paraCentavos(venda.valor);
  const titulo = produtos.join(', ') || (venda.detalhada ? 'Venda registrada' : 'Venda sem itens detalhados');
  const aReceber = paraCentavos(venda.saldoEmAberto) > 0;

  return (
    <Tocavel accessibilityRole="button" escala={false} style={[styles.linha, styles.venda]}
      onPress={() => router.push({ pathname: '/historico/[id]', params: { id: venda.id } })}>
      <View style={[styles.leadVenda, { backgroundColor: fundo }]}>
        <Icone nome={icone} cor={tinta} />
      </View>
      <View style={styles.flexivel}>
        <Text numberOfLines={1} style={[tipo.corpo, { color: tema.tinta }]}>{titulo}</Text>
        <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaSuave }]}>
          {[aReceber ? 'A receber' : pagamento, horario].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[tipo.corpoForte, styles.valorVenda, { color: aReceber ? tema.tintaFraca : tema.sucesso[1] }]}>
        {valor === null ? '—' : `${aReceber ? '' : '+'}${formatarCentavos(valor)}`}
      </Text>
    </Tocavel>
  );
}

export default function Inicio() {
  const tema = useTema();
  const { bottom } = useSafeAreaInsets();
  const { conta, consultarVendas, detalharVenda } = useSessao();
  const { requisitar } = useNegocio();
  const consulta = useConsultaDeTela(useCallback(async (sinal) => {
    const api = criarApiAjustes(requisitar, conta?.contaId);
    // incluirItens traz itens e forma de pagamento na própria listagem; o detalhe por venda
    // fica só como alternativa para uma API que ainda não devolve `itens`.
    const vendasRecentes = consultarVendas({ situacao: 'VALIDA', tamanho: 4, incluirItens: true }, { sinal })
      .then(({ registros }) => Promise.all(registros.map(async (venda) => {
        if (Array.isArray(venda.itens) || !venda.detalhada || sinal.aborted) return venda;
        const detalhe = await detalharVenda(venda.id, { sinal }).catch(() => null);
        return { ...venda, itens: detalhe?.itens, formaPagamentoInformada: detalhe?.formaPagamentoInformada };
      })));
    const [meta, vendas] = await Promise.allSettled([api.metaDia({ sinal }), vendasRecentes]);
    return {
      meta: meta.value,
      vendas: vendas.value ?? null,
      falha: meta.status === 'rejected' || vendas.status === 'rejected',
    };
  }, [consultarVendas, conta?.contaId, detalharVenda, requisitar]));
  const { meta, vendas = null, falha } = consulta.dados ?? {};
  const erro = falha || consulta.erro ? 'Não foi possível atualizar todos os dados do Início.' : '';

  return (
    <View style={[styles.tela, { backgroundColor: tema.fundo }]}>
      <ScrollView contentContainerStyle={[styles.conteudo, { paddingBottom: Math.max(grade.rodapeComNav, bottom + medida.nav.altura + espaco.x8) }]}>
        <Cabecalho tema={tema} />
        <Entrada><Resumo tema={tema} meta={meta} carregando={consulta.carregando} negocio={conta?.nome} /></Entrada>
        <Atalhos tema={tema} />
        {erro ? (
          <Tocavel accessibilityRole="button" accessibilityLabel={`${erro} Tentar novamente`}
            onPress={consulta.recarregar}
            style={[styles.tentar, { backgroundColor: tema.atencao[0] }]}>
            <Text accessibilityLiveRegion="polite" style={[tipo.apoio, styles.flexivel, { color: tema.atencao[1] }]}>{erro}</Text>
            <Icone nome="sync" cor={tema.atencao[1]} />
          </Tocavel>
        ) : null}
        <Entrada indice={5} style={[styles.recentes, { backgroundColor: tema.superficie }]}>
          <View style={styles.linha}>
            <Text accessibilityRole="header" style={[tipo.secao, styles.flexivel, { color: tema.tinta }]}>Vendas recentes</Text>
            <Tocavel accessibilityRole="button" onPress={() => router.push('/historico')} style={styles.verTodas}>
              <Text style={[tipo.apoioForte, { color: tema.tintaFraca }]} numberOfLines={1}>Ver todas</Text>
            </Tocavel>
          </View>
          {vendas?.map((venda) => <VendaRecente key={venda.id} venda={venda} tema={tema} />)}
          {vendas?.length === 0 && <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Nenhuma venda registrada.</Text>}
          {vendas === null && consulta.carregando && <Esqueleto altura={medida.linha * 3} arredondado={raio.r20} />}
        </Entrada>
      </ScrollView>
      <BarraNavegacao abaAtiva="inicio" aplicarAreaSegura={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { paddingHorizontal: grade.margem, gap: espaco.x6 },
  flexivel: { flex: 1, minWidth: 0 },
  cabecalho: { minHeight: medida.cabecalho, flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  pilulaIa: {
    minHeight: medida.pilulaPequena, borderRadius: raio.r24, overflow: 'hidden', paddingHorizontal: espaco.x4,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: espaco.x2,
  },
  resumo: { paddingHorizontal: espaco.x5, paddingVertical: espaco.x4, borderRadius: raio.r32, overflow: 'hidden' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  ocultar: { minHeight: medida.alvoMinimo, minWidth: medida.alvoMinimo, alignItems: 'center', justifyContent: 'center', marginVertical: -espaco.x2 },
  carregandoTotal: { marginTop: espaco.x2 },
  valorResumo: { marginTop: espaco.x2 },
  encolher: { flexShrink: 1 },
  rodapeResumo: { marginTop: espaco.x4, justifyContent: 'space-between', flexWrap: 'wrap' },
  pilulaSemana: {
    minHeight: medida.chip, paddingHorizontal: espaco.x4, borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x2, borderRadius: raio.pilula,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  atalhos: { flexDirection: 'row', gap: grade.gutter },
  atalho: { flex: 1, minWidth: 0 },
  atalhoToque: { alignItems: 'center', gap: espaco.x2 },
  iconeAtalho: { width: medida.botao, maxWidth: '100%', aspectRatio: 1, borderRadius: raio.r28, alignItems: 'center', justifyContent: 'center' },
  recentes: { padding: espaco.x5, borderRadius: raio.r32 },
  verTodas: { minHeight: medida.alvoMinimo, justifyContent: 'center', flexShrink: 0 },
  venda: { minHeight: medida.botao, gap: espaco.x4 },
  leadVenda: { width: medida.lead, height: medida.lead, borderRadius: raio.r12, justifyContent: 'center', alignItems: 'center' },
  valorVenda: { fontVariant: ['tabular-nums'], flexShrink: 0 },
  tentar: { minHeight: medida.alvoMinimo, borderRadius: raio.r20, padding: espaco.x3, flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
});
