import { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { espaco, grade, medida, numero, raio, tipo } from '../../../theme';
import { Esqueleto, TituloSecao } from '../../components/Blocos';
import { FileiraChips } from '../../components/Controles';
import { Entrada } from '../../components/Movimento';
import { BotaoIcone, CabecalhoV4, FolhaV4, LinhaV4, NotaV4, OpcoesV4 } from '../../components/TelaV4';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';
import { Botao } from '../acesso/componentes';

const mesAtual = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date());
const periodos = [
  { id: 'hoje', nome: 'Hoje', titulo: 'Hoje' },
  { id: 'ontem', nome: 'Ontem', titulo: 'Ontem' },
  { id: '7dias', nome: '7 dias', titulo: 'Últimos 7 dias' },
  { id: 'mes', nome: mesAtual[0].toUpperCase() + mesAtual.slice(1), titulo: 'Este mês' },
  { id: 'ano', nome: 'Este ano', titulo: 'Este ano' },
  { id: 'todo', nome: 'Todo período', titulo: 'Todo o período' },
];

const pagamentos = [
  { valor: '', titulo: 'Todas' },
  { valor: 'DINHEIRO', titulo: 'Dinheiro' },
  { valor: 'PIX', titulo: 'Pix' },
  { valor: 'CARTAO_DEBITO', titulo: 'Débito' },
  { valor: 'CARTAO_CREDITO', titulo: 'Crédito' },
  { valor: 'OUTRA', titulo: 'Outra' },
];

const situacoes = [
  { valor: '', titulo: 'Todas' },
  { valor: 'VALIDA', titulo: 'Concluídas' },
  { valor: 'CANCELADA', titulo: 'Canceladas' },
];

// Ícone e nome da forma informada (lead da linha).
const FORMAS = {
  DINHEIRO: ['cash', 'Dinheiro'], PIX: ['pix', 'Pix'], CARTAO_DEBITO: ['card', 'Débito'],
  CARTAO_CREDITO: ['card', 'Crédito'], OUTRA: ['more', 'Outra'],
};
const qtd = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

function dataApi(data) {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
}

function obterPeriodo(id) {
  if (id === 'todo') return {};
  const hoje = new Date();
  hoje.setHours(12, 0, 0, 0);
  const de = new Date(hoje);
  const ate = new Date(hoje);
  if (id === 'ontem') {
    de.setDate(de.getDate() - 1);
    ate.setDate(ate.getDate() - 1);
  } else if (id === '7dias') {
    de.setDate(de.getDate() - 6);
  } else if (id === 'mes') {
    de.setDate(1);
  } else if (id === 'ano') {
    de.setMonth(0, 1);
  }
  return { de: dataApi(de), ate: dataApi(ate) };
}

function preco(valor) {
  const centavos = paraCentavos(valor);
  return centavos === null ? '—' : formatarCentavos(centavos);
}

function dataCurta(data) {
  const partes = String(data ?? '').split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}` : '';
}

function idCurto(id) {
  return String(id ?? '').slice(-4).toUpperCase();
}

function descricaoItens(venda) {
  const itens = (venda.itens ?? []).map((item) => [
    item.quantidade == null ? null : qtd.format(item.quantidade), item.nome, item.diferenciador,
  ].filter(Boolean).join(' '));
  return itens.join(', ') || (venda.detalhada ? 'Venda registrada' : 'Venda sem itens detalhados');
}

export default function VendasIntegrada({
  consultarVendas,
  onVoltar,
  onAbrirVenda,
  onExportar,
  estadoInicial,
  onPersistirEstado,
  periodoOrigem,
  produto,
}) {
  const [periodoAtivo, setPeriodoAtivo] = useState(() => periodoOrigem ? 'origem' : (estadoInicial?.periodoAtivo ?? (produto ? 'mes' : 'hoje')));
  const [situacao, setSituacao] = useState(() => estadoInicial?.situacao ?? '');
  const [pagamento, setPagamento] = useState(() => estadoInicial?.pagamento ?? '');
  const [situacaoRascunho, setSituacaoRascunho] = useState(situacao);
  const [pagamentoRascunho, setPagamentoRascunho] = useState(pagamento);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const [pagina, setPagina] = useState(() => estadoInicial?.pagina ?? 0);
  const [resultado, setResultado] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [recarregar, setRecarregar] = useState(0);
  const { bottom } = useSafeAreaInsets();
  const tema = useTema();
  const styles = useEstilos();

  const { de, ate } = periodoOrigem ?? {};
  const periodo = useMemo(() => periodoAtivo === 'origem' ? { de, ate } : obterPeriodo(periodoAtivo), [periodoAtivo, de, ate]);
  const filtros = useMemo(() => ({
    ...periodo,
    situacao: situacao || undefined,
    formaPagamentoInformada: pagamento || undefined,
    produtoId: produto?.id,
    incluirItens: true,
  }), [periodo, situacao, pagamento, produto?.id]);
  const registros = resultado?.registros ?? [];
  const paginas = resultado?.totalPaginas ?? 0;
  const filtrosAtivos = Boolean(situacao || pagamento);
  const opcoesPeriodo = [
    ...(periodoOrigem ? [{ id: 'origem', rotulo: `${dataCurta(de)} – ${dataCurta(ate)}` }] : []),
    ...periodos.map(({ id, nome }) => ({ id, rotulo: nome })),
  ];
  const tituloPeriodo = periodoAtivo === 'origem' ? `${dataCurta(de)} a ${dataCurta(ate)}`
    : periodoAtivo === 'hoje' ? `Hoje, ${dataCurta(periodo.ate)}`
      : periodoAtivo === 'ontem' ? `Ontem, ${dataCurta(periodo.ate)}`
        : (periodos.find((item) => item.id === periodoAtivo)?.titulo ?? 'Vendas');

  useEffect(() => {
    onPersistirEstado?.({ periodoAtivo, situacao, pagamento, pagina });
  }, [onPersistirEstado, periodoAtivo, situacao, pagamento, pagina]);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      setCarregando(true);
      setErro('');
      try {
        const dados = await consultarVendas({ ...filtros, pagina, tamanho: 20 });
        if (ativo) setResultado(dados);
      } catch (falha) {
        if (ativo) setErro(falha.message || 'Não foi possível carregar as vendas.');
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    carregar();
    return () => {
      ativo = false;
    };
  }, [consultarVendas, filtros, pagina, recarregar]);

  function abrirFiltros() {
    setSituacaoRascunho(situacao);
    setPagamentoRascunho(pagamento);
    setFiltrosAbertos(true);
  }

  function aplicarFiltros() {
    setSituacao(situacaoRascunho);
    setPagamento(pagamentoRascunho);
    setPagina(0);
    setFiltrosAbertos(false);
  }

  async function exportarPagina() {
    if (onExportar) {
      const { incluirItens: _itens, ...semItens } = filtros;
      onExportar(registros, resultado, semItens);
      return;
    }
    const linhas = [
      'Venda;Data;Horário;Origem;Situação;Valor',
      ...registros.map((venda) => [venda.id, venda.dataOcorrencia, venda.horaOcorrencia, venda.origem, venda.situacao, preco(venda.valor)].join(';')),
    ];
    await Share.share({ message: linhas.join('\n'), title: 'Vendas' }).catch(() => {});
  }

  const validas = registros.filter((venda) => venda.situacao === 'VALIDA');
  const canceladas = registros.filter((venda) => venda.situacao === 'CANCELADA');
  const valorValido = validas.reduce((total, venda) => total + (paraCentavos(venda.valor) ?? 0), 0);
  const umaPagina = paginas <= 1;

  function renderizarCabecalho() {
    return (
      <View>
        <CabecalhoV4 titulo={produto ? 'Vendas do produto' : 'Vendas'} tema={tema} onVoltar={onVoltar}
          direita={<BotaoIcone nome="filter" rotulo="Filtrar vendas" tema={tema} onPress={abrirFiltros}
            marcador={filtrosAtivos ? tema.destaque : undefined} />} />
        {produto ? <Text numberOfLines={1} style={[tipo.apoio, styles.produto, { color: tema.tintaFraca }]}>{produto.nome}</Text> : null}

        <View style={styles.chips}>
          <FileiraChips rotulo="Período" valor={periodoAtivo} opcoes={opcoesPeriodo}
            onChange={(id) => { setPeriodoAtivo(id); setPagina(0); }} />
        </View>

        <Entrada style={[styles.resumo, { backgroundColor: tema.superficie }]}>
          <Metrica tema={tema} styles={styles} valor={reaisSemCentavos(valorValido)} rotulo={umaPagina ? 'vendido' : 'vendido na página'} />
          <Metrica tema={tema} styles={styles} valor={String(validas.length)} rotulo={validas.length === 1 ? 'venda' : 'vendas'} />
          <Metrica tema={tema} styles={styles} valor={String(canceladas.length)} rotulo={canceladas.length === 1 ? 'cancelada' : 'canceladas'} />
        </Entrada>
        {!umaPagina && (
          <Text style={[tipo.apoio, styles.nota, { color: tema.tintaFraca }]}>
            Resumo dos {registros.length} registros desta página.
          </Text>
        )}

        <TituloSecao titulo={tituloPeriodo} acao="Exportar" onAcao={exportarPagina} />
        {erro ? <View style={styles.erro}><NotaV4 tema={tema} cor={tema.erro} icone="alert">{erro}</NotaV4></View> : null}
      </View>
    );
  }

  function renderizarVenda({ item: venda, index }) {
    const cancelada = venda.situacao === 'CANCELADA';
    const aReceber = !cancelada && paraCentavos(venda.saldoEmAberto) > 0;
    const [icone, forma] = FORMAS[venda.formaPagamentoInformada] ?? ['clock', null];
    const detalhe = [`#${idCurto(venda.id)}`, forma, String(venda.horaOcorrencia ?? '').slice(0, 5)].filter(Boolean).join(' · ');
    const primeira = index === 0;
    const ultima = index === registros.length - 1;
    return (
      <Entrada indice={index} style={[styles.linha, { backgroundColor: tema.superficie },
        primeira && styles.primeira, ultima && styles.ultima]}>
        <LinhaV4 tema={tema} divisoria={!primeira} icone={icone} rotulo={descricaoItens(venda)} detalhe={detalhe}
          selo={cancelada ? { texto: 'Cancelada', cor: tema.erro } : aReceber ? 'A receber' : null}
          valor={preco(venda.valor)} valorRiscado={cancelada}
          valorEstilo={cancelada ? { color: tema.tintaFraca } : undefined}
          rotuloAcessivel={`Venda ${idCurto(venda.id)}, ${preco(venda.valor)}${cancelada ? ', cancelada' : ''}`}
          onPress={() => onAbrirVenda?.(venda.id)} />
      </Entrada>
    );
  }

  function renderizarRodape() {
    return (
      <View style={styles.rodape}>
        {paginas > 1 && (
          <View style={styles.paginacao}>
            <BotaoIcone nome="back" rotulo="Página anterior" tema={tema} desabilitado={pagina === 0 || carregando}
              onPress={() => setPagina((valor) => Math.max(0, valor - 1))} />
            <Text style={[tipo.apoioForte, numero, { color: tema.tinta }]}>Página {pagina + 1} de {paginas}</Text>
            <BotaoIcone nome="chev" rotulo="Próxima página" tema={tema} desabilitado={pagina + 1 >= paginas || carregando}
              onPress={() => setPagina((valor) => Math.min(paginas - 1, valor + 1))} />
          </View>
        )}
        <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>Canceladas aparecem no histórico, mas não entram no total.</Text>
      </View>
    );
  }

  function renderizarVazio() {
    if (carregando) return <Esqueleto altura={medida.linha * 5} />;
    if (erro) {
      return <Botao variante="secundario" tamanho="medio" icone="sync" onPress={() => setRecarregar((valor) => valor + 1)}>Tentar de novo</Botao>;
    }
    return <NotaV4 tema={tema} icone="search">Nenhuma venda neste período.</NotaV4>;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={carregando && !resultado ? [] : registros}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderizarVenda}
        ListHeaderComponent={renderizarCabecalho()}
        ListFooterComponent={registros.length ? renderizarRodape() : null}
        ListEmptyComponent={renderizarVazio()}
        contentContainerStyle={[styles.conteudo, { paddingBottom: Math.max(espaco.x6, bottom) }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={carregando && Boolean(resultado)} tintColor={tema.tinta} colors={[tema.tinta]}
          onRefresh={() => setRecarregar((valor) => valor + 1)} />}
      />

      <FolhaV4
        visivel={filtrosAbertos}
        titulo="Filtrar vendas"
        subtitulo="Combine a situação e a forma de pagamento."
        onFechar={() => setFiltrosAbertos(false)}
        rodape={<Botao onPress={aplicarFiltros}>Aplicar filtros</Botao>}>
        <View style={styles.grupoFiltro}>
          <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Situação</Text>
          <OpcoesV4 tema={tema} grupo="Situação" quebrar valor={situacaoRascunho} onChange={setSituacaoRascunho}
            opcoes={situacoes.map((opcao) => ({ id: opcao.valor, rotulo: opcao.titulo }))} />
        </View>
        <View style={styles.grupoFiltro}>
          <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Pagamento</Text>
          <OpcoesV4 tema={tema} grupo="Pagamento" quebrar valor={pagamentoRascunho} onChange={setPagamentoRascunho}
            opcoes={pagamentos.map((opcao) => ({ id: opcao.valor, rotulo: opcao.titulo }))} />
        </View>
      </FolhaV4>
    </View>
  );
}

function Metrica({ valor, rotulo, tema, styles }) {
  return (
    <View style={styles.metrica} accessible accessibilityLabel={`${valor} ${rotulo}`}>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[tipo.secao, numero, { color: tema.tinta }]}>{valor}</Text>
      <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaFraca }]}>{rotulo}</Text>
    </View>
  );
}

function reaisSemCentavos(centavos) {
  const texto = formatarCentavos(centavos);
  return texto.endsWith(',00') ? texto.slice(0, -3) : texto;
}

// Vendas.png / EscuroVendas.png
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: { flex: 1, backgroundColor: tema.fundo },
  conteudo: { paddingHorizontal: grade.margem },
  produto: { textAlign: 'center' },
  chips: { marginTop: espaco.x6 },
  resumo: { marginTop: espaco.x6, borderRadius: raio.r28, padding: espaco.x5, flexDirection: 'row', gap: espaco.x4 },
  metrica: { flex: 1, minWidth: 0 },
  nota: { marginTop: espaco.x2 },
  erro: { marginBottom: espaco.x3 },
  linha: { overflow: 'hidden' },
  primeira: { borderTopLeftRadius: raio.r28, borderTopRightRadius: raio.r28 },
  ultima: { borderBottomLeftRadius: raio.r28, borderBottomRightRadius: raio.r28 },
  rodape: { marginTop: espaco.x4, gap: espaco.x4 },
  paginacao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espaco.x2 },
  grupoFiltro: { gap: espaco.x2 },
}));
