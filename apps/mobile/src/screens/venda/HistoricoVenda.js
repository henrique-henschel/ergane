import { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    Pressable,
    SafeAreaView,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarraNavegacaoFlutuante } from '../gestao/Produtos';

const periodos = [
    { id: 'hoje', nome: 'Hoje', titulo: 'Hoje' },
    { id: 'ontem', nome: 'Ontem', titulo: 'Ontem' },
    { id: '7dias', nome: '7 dias', titulo: 'Últimos 7 dias' },
    { id: 'mes', nome: 'Este mês', titulo: 'Este mês' },
    { id: 'ano', nome: 'Este ano', titulo: 'Este ano' },
    { id: 'todo', nome: 'Todo período', titulo: 'Todo o período' },
];

const pagamentos = [
    { valor: '', titulo: 'Todas' },
    { valor: 'DINHEIRO', titulo: 'Dinheiro' },
    { valor: 'PIX', titulo: 'Pix' },
    { valor: 'CARTAO_DEBITO', titulo: 'Cartão de débito' },
    { valor: 'CARTAO_CREDITO', titulo: 'Cartão de crédito' },
    { valor: 'OUTRA', titulo: 'Outra' },
];

const situacoes = [
    { valor: '', titulo: 'Todas' },
    { valor: 'VALIDA', titulo: 'Concluídas' },
    { valor: 'CANCELADA', titulo: 'Canceladas' },
];

function dataApi(data) {
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(
        2,
        '0'
    )}-${String(data.getDate()).padStart(2, '0')}`;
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
    return `R$ ${Number(valor ?? 0)
        .toFixed(2)
        .replace('.', ',')}`;
}

function dataHora(data, hora) {
    const partes = String(data ?? '').split('-');
    const dataCurta = partes.length === 3 ? `${partes[2]}/${partes[1]}` : '';
    const horaCurta = hora ? String(hora).slice(0, 5) : '';
    return [dataCurta, horaCurta].filter(Boolean).join(' · ');
}

function idCurto(id) {
    return String(id ?? '')
        .slice(0, 8)
        .toUpperCase();
}

export default function VendasIntegrada({
    consultarVendas,
    consultarDetalhe,
    onVoltar,
    onAbrirVenda,
    onNavegar,
    onExportar,
    estadoInicial,
    onPersistirEstado,
    periodoOrigem,
}) {
    const [periodoAtivo, setPeriodoAtivo] = useState(() => periodoOrigem ? 'origem' : (estadoInicial?.periodoAtivo ?? 'hoje'));
    const [situacao, setSituacao] = useState(() => estadoInicial?.situacao ?? '');
    const [pagamento, setPagamento] = useState(() => estadoInicial?.pagamento ?? '');
    const [situacaoRascunho, setSituacaoRascunho] = useState(() => estadoInicial?.situacao ?? '');
    const [pagamentoRascunho, setPagamentoRascunho] = useState(() => estadoInicial?.pagamento ?? '');
    const [filtrosAbertos, setFiltrosAbertos] = useState(false);
    const [pagina, setPagina] = useState(() => estadoInicial?.pagina ?? 0);
    const [resultado, setResultado] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [recarregar, setRecarregar] = useState(0);
    const [detalhe, setDetalhe] = useState(null);
    const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
    const consultaDetalheAtual = useRef(null);
    const { bottom } = useSafeAreaInsets();
    const movimentoReduzido = useMovimentoReduzido();
    const animacaoModal = movimentoReduzido ? 'none' : 'slide';

    const { de, ate } = periodoOrigem ?? {};
    const periodo = useMemo(() => periodoAtivo === 'origem' ? { de, ate } : obterPeriodo(periodoAtivo), [periodoAtivo, de, ate]);
    const filtros = useMemo(
        () => ({
            ...periodo,
            situacao: situacao || undefined,
            formaPagamentoInformada: pagamento || undefined,
        }),
        [periodo, situacao, pagamento]
    );
    const registros = resultado?.registros ?? [];
    const paginas = resultado?.totalPaginas ?? 0;
    const tituloPeriodo =
        periodoAtivo === 'origem' ? `Vendas de ${dataHora(de)} a ${dataHora(ate)}`
            : (periodos.find((item) => item.id === periodoAtivo)?.titulo ?? 'Vendas');

    useEffect(() => {
        onPersistirEstado?.({ periodoAtivo, situacao, pagamento, pagina });
    }, [onPersistirEstado, periodoAtivo, situacao, pagamento, pagina]);

    useEffect(() => () => { consultaDetalheAtual.current = null; }, []);

    useEffect(() => {
        let ativo = true;
        async function carregar() {
            setCarregando(true);
            setErro('');
            try {
                const dados = await consultarVendas({
                    ...filtros,
                    pagina,
                    tamanho: 20,
                });
                if (ativo) setResultado(dados);
            } catch (falha) {
                if (ativo) {
                    setErro(falha.message || 'Não foi possível carregar as vendas.');
                }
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

    async function abrirDetalhes(venda) {
        if (onAbrirVenda) {
            onAbrirVenda(venda.id);
            return;
        }

        const consulta = {};
        consultaDetalheAtual.current = consulta;
        setDetalhe(null);
        setCarregandoDetalhe(true);
        try {
            const dados = await consultarDetalhe(venda.id);
            if (consultaDetalheAtual.current === consulta) setDetalhe(dados);
        } catch (falha) {
            if (consultaDetalheAtual.current === consulta) {
                Alert.alert('Não foi possível abrir a venda', falha.message);
            }
        } finally {
            if (consultaDetalheAtual.current === consulta) setCarregandoDetalhe(false);
        }
    }

    function fecharDetalhe() {
        consultaDetalheAtual.current = null;
        setCarregandoDetalhe(false);
        setDetalhe(null);
    }

    async function exportarPagina() {
        if (onExportar) {
            onExportar(registros, resultado);
            return;
        }

        const linhas = [
            'Venda;Data;Horário;Origem;Situação;Valor',
            ...registros.map((venda) =>
                [
                    venda.id,
                    venda.dataOcorrencia,
                    venda.horaOcorrencia,
                    venda.origem,
                    venda.situacao,
                    preco(venda.valor),
                ].join(';')
            ),
        ];
        try {
            await Share.share({ message: linhas.join('\n'), title: 'Vendas' });
        } catch (falha) {
            Alert.alert('Exportar vendas', falha.message);
        }
    }

    const validas = registros.filter((venda) => venda.situacao === 'VALIDA');
    const canceladas = registros.filter(
        (venda) => venda.situacao === 'CANCELADA'
    );
    const valorValido = validas.reduce(
        (total, venda) => total + Number(venda.valor ?? 0),
        0
    );

    function renderizarCabecalho() {
        return (
            <View>
                <View style={styles.cabecalho}>
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel="Voltar"
                        style={styles.botaoRedondo}
                        onPress={onVoltar}>
                        <Text style={styles.iconeVoltar}>‹</Text>
                    </TouchableOpacity>
                    <Text style={styles.titulo}>Vendas</Text>
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel="Filtrar vendas"
                        style={styles.botaoRedondo}
                        onPress={abrirFiltros}>
                        <Text style={styles.iconeFiltro}>▽</Text>
                    </TouchableOpacity>
                </View>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.periodos}>
                    {periodos.map((item) => {
                        const ativo = periodoAtivo === item.id;
                        return (
                            <TouchableOpacity
                                key={item.id}
                                style={[styles.botaoPeriodo, ativo && styles.periodoAtivo]}
                                onPress={() => {
                                    setPeriodoAtivo(item.id);
                                    setPagina(0);
                                }}>
                                <Text
                                    style={[
                                        styles.textoPeriodo,
                                        ativo && styles.textoPeriodoAtivo,
                                    ]}>
                                    {item.nome}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                <View style={styles.resumo}>
                    <View style={styles.metrica}>
                        <Text style={styles.valorMetrica}>
                            {preco(valorValido).replace(',00', '')}
                        </Text>
                        <Text style={styles.rotuloMetrica}>válido nesta página</Text>
                    </View>
                    <View style={styles.metrica}>
                        <Text style={styles.valorMetrica}>{validas.length}</Text>
                        <Text style={styles.rotuloMetrica}>vendas na página</Text>
                    </View>
                    <View style={styles.metrica}>
                        <Text style={styles.valorMetrica}>{canceladas.length}</Text>
                        <Text style={styles.rotuloMetrica}>canceladas</Text>
                    </View>
                </View>
                <Text style={styles.notaResumo}>
                    Resumo dos {registros.length} registros carregados nesta página.
                </Text>

                <View style={styles.tituloListaLinha}>
                    <Text style={styles.tituloLista}>{tituloPeriodo}</Text>
                    <TouchableOpacity
                        style={styles.botaoExportar}
                        onPress={exportarPagina}>
                        <Text style={styles.textoExportar}>Exportar</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    function renderizarCabecalhoEstado() {
        return (
            <View style={styles.cabecalho}>
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Voltar"
                    style={styles.botaoRedondo}
                    onPress={onVoltar}>
                    <Text style={styles.iconeVoltar}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.titulo}>Vendas</Text>
                <View style={styles.botaoRedondo} />
            </View>
        );
    }

    function renderizarVenda({ item: venda, index }) {
        const cancelada = venda.situacao === 'CANCELADA';
        return (
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Venda ${idCurto(venda.id)}, ${preco(venda.valor)}`}
                style={[
                    styles.linhaVenda,
                    index === 0 && styles.primeiraLinha,
                    index === registros.length - 1 && styles.ultimaLinha,
                ]}
                onPress={() => abrirDetalhes(venda)}>
                <View style={styles.iconePagamento}>
                    <Text style={styles.simboloPagamento}>
                        {cancelada ? '◇' : venda.detalhada ? '▤' : '◷'}
                    </Text>
                </View>
                <View style={[styles.conteudoVenda, index > 0 && styles.separador]}>
                    <Text style={styles.descricaoVenda} numberOfLines={1}>
                        Venda #{idCurto(venda.id)}
                    </Text>
                    <View style={styles.metadadosLinha}>
                        <Text
                            style={[
                                styles.etiquetaStatus,
                                cancelada ? styles.etiquetaCancelada : styles.etiquetaValida,
                            ]}>
                            {cancelada ? 'Cancelada' : 'Válida'}
                        </Text>
                        <Text style={styles.metadadosVenda} numberOfLines={1}>
                            {dataHora(venda.dataOcorrencia, venda.horaOcorrencia)}
                        </Text>
                    </View>
                </View>
                <Text style={[styles.valorVenda, cancelada && styles.valorCancelado]}>
                    {preco(venda.valor)}
                </Text>
                <Text style={styles.setaVenda}>›</Text>
            </TouchableOpacity>
        );
    }

    function renderizarRodape() {
        return (
            <View>
                {paginas > 1 && (
                    <View style={styles.paginacao}>
                        <TouchableOpacity
                            disabled={pagina === 0 || carregando}
                            style={[
                                styles.botaoPagina,
                                (pagina === 0 || carregando) && styles.desabilitado,
                            ]}
                            onPress={() => setPagina((valor) => Math.max(0, valor - 1))}>
                            <Text>Anterior</Text>
                        </TouchableOpacity>
                        <Text style={styles.textoPaginacao}>
                            {pagina + 1} de {paginas}
                        </Text>
                        <TouchableOpacity
                            disabled={pagina + 1 >= paginas || carregando}
                            style={[
                                styles.botaoPagina,
                                (pagina + 1 >= paginas || carregando) && styles.desabilitado,
                            ]}
                            onPress={() =>
                                setPagina((valor) => Math.min(paginas - 1, valor + 1))
                            }>
                            <Text>Próxima</Text>
                        </TouchableOpacity>
                    </View>
                )}
                <Text style={styles.observacao}>
                    Canceladas aparecem no histórico, mas não entram no total.
                </Text>
            </View>
        );
    }

    function renderizarOpcoes(titulo, opcoes, selecionado, definir) {
        return (
            <View>
                <Text style={styles.rotuloFiltro}>{titulo}</Text>
                {opcoes.map((opcao) => (
                    <TouchableOpacity
                        key={opcao.valor || `todas-${titulo}`}
                        style={styles.opcaoFiltro}
                        onPress={() => definir(opcao.valor)}>
                        <Text style={styles.radio}>
                            {selecionado === opcao.valor ? '●' : '○'}
                        </Text>
                        <Text style={styles.textoOpcao}>{opcao.titulo}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        );
    }

    if (carregando && !resultado) {
        return (
            <SafeAreaView style={styles.container}>
                {renderizarCabecalhoEstado()}
                <View style={styles.estado}>
                    <ActivityIndicator size="large" color="#111216" />
                    <Text style={styles.textoEstado}>Carregando vendas…</Text>
                </View>
                <BarraNavegacaoFlutuante abaAtiva="historicoVendas" onNavegar={onNavegar} />
            </SafeAreaView>
        );
    }

    if (erro && !resultado) {
        return (
            <SafeAreaView style={styles.container}>
                {renderizarCabecalhoEstado()}
                <View style={styles.estado}>
                    <Text style={styles.erro}>{erro}</Text>
                    <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.botaoAplicar}
                        onPress={() => setRecarregar((valor) => valor + 1)}>
                        <Text style={styles.textoBotaoAplicar}>Tentar novamente</Text>
                    </TouchableOpacity>
                </View>
                <BarraNavegacaoFlutuante abaAtiva="historicoVendas" onNavegar={onNavegar} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            {erro ? <Text accessibilityLiveRegion="polite" style={styles.faixaErro}>{erro}</Text> : null}
            <FlatList
                data={registros}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderizarVenda}
                ListHeaderComponent={renderizarCabecalho}
                ListFooterComponent={renderizarRodape}
                ListEmptyComponent={
                    <View style={styles.listaVazia}>
                        <Text style={styles.textoListaVazia}>
                            Nenhuma venda encontrada.
                        </Text>
                    </View>
                }
                contentContainerStyle={[styles.conteudo, { paddingBottom: 112 + bottom }]}
                showsVerticalScrollIndicator={false}
                refreshing={carregando}
                onRefresh={() => setRecarregar((valor) => valor + 1)}
            />

            <Modal
                visible={filtrosAbertos}
                transparent
                animationType={animacaoModal}
                onRequestClose={() => setFiltrosAbertos(false)}>
                <View style={styles.fundoModal}>
                    <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => setFiltrosAbertos(false)} />
                    <ScrollView style={styles.rolagemModal} contentContainerStyle={styles.modal} accessibilityViewIsModal>
                        <View style={styles.cabecalhoModal}>
                            <Text accessibilityRole="header" style={styles.tituloModal}>Filtrar vendas</Text>
                            <TouchableOpacity accessibilityRole="button" style={styles.alvoFechar} onPress={() => setFiltrosAbertos(false)}>
                                <Text style={styles.fecharModal}>Fechar</Text>
                            </TouchableOpacity>
                        </View>
                        {renderizarOpcoes(
                            'Status',
                            situacoes,
                            situacaoRascunho,
                            setSituacaoRascunho
                        )}
                        {renderizarOpcoes(
                            'Pagamento',
                            pagamentos,
                            pagamentoRascunho,
                            setPagamentoRascunho
                        )}
                        <TouchableOpacity
                            accessibilityRole="button"
                            style={styles.botaoAplicar}
                            onPress={aplicarFiltros}>
                            <Text style={styles.textoBotaoAplicar}>Aplicar filtros</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </Modal>

            <Modal
                visible={carregandoDetalhe || Boolean(detalhe)}
                transparent
                animationType={animacaoModal}
                onRequestClose={fecharDetalhe}>
                <View style={styles.fundoModal}>
                    <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={fecharDetalhe} />
                    <ScrollView style={styles.rolagemModal} contentContainerStyle={styles.modal} accessibilityViewIsModal>
                        <View style={styles.cabecalhoModal}>
                            <Text accessibilityRole="header" style={styles.tituloModal}>
                                {detalhe
                                    ? `Venda #${idCurto(detalhe.id)}`
                                    : 'Carregando venda…'}
                            </Text>
                            <TouchableOpacity accessibilityRole="button" style={styles.alvoFechar} onPress={fecharDetalhe}>
                                <Text style={styles.fecharModal}>Fechar</Text>
                            </TouchableOpacity>
                        </View>
                        {carregandoDetalhe ? (
                            <ActivityIndicator size="large" color="#111216" />
                        ) : detalhe ? (
                            <View style={styles.detalheConteudo}>
                                <Text style={styles.detalheDescricao}>
                                    {(detalhe.itens ?? [])
                                        .map(
                                            (item) =>
                                                `${item.quantidade} ${item.nome}${item.diferenciador ? ` · ${item.diferenciador}` : ''
                                                }`
                                        )
                                        .join(', ') || 'Venda sem itens detalhados'}
                                </Text>
                                <Text style={styles.detalheLinha}>
                                    {dataHora(detalhe.dataOcorrencia, detalhe.horaOcorrencia)}
                                </Text>
                                <Text style={styles.detalheLinha}>
                                    Pagamento:{' '}
                                    {detalhe.formaPagamentoInformada ?? 'Não informado'}
                                </Text>
                                <Text style={styles.detalheLinha}>
                                    Situação:{' '}
                                    {detalhe.situacao === 'CANCELADA' ? 'Cancelada' : 'Válida'}
                                </Text>
                                <Text style={styles.detalheTotal}>
                                    {preco(detalhe.totalRegistrado)}
                                </Text>
                            </View>
                        ) : null}
                    </ScrollView>
                </View>
            </Modal>
            <BarraNavegacaoFlutuante abaAtiva="historicoVendas" onNavegar={onNavegar} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F2F3F0' },
    conteudo: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 112 },
    cabecalho: {
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    botaoRedondo: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    iconeVoltar: {
        marginTop: -5,
        color: '#111216',
        fontSize: 38,
        lineHeight: 42,
    },
    iconeFiltro: { marginTop: -3, color: '#111216', fontSize: 28 },
    titulo: {
        color: '#111216',
        fontSize: 22,
        fontWeight: '700',
        letterSpacing: -0.5,
    },
    periodos: { gap: 8, paddingRight: 24, paddingTop: 24, paddingBottom: 1 },
    botaoPeriodo: {
        minHeight: 44,
        paddingHorizontal: 19,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    periodoAtivo: { backgroundColor: '#111216' },
    textoPeriodo: { color: '#55575A', fontSize: 14, fontWeight: '600' },
    textoPeriodoAtivo: { color: '#FFFFFF' },
    resumo: {
        minHeight: 81,
        marginTop: 24,
        paddingHorizontal: 14,
        borderRadius: 28,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFFFFF',
    },
    metrica: { flex: 1 },
    valorMetrica: {
        color: '#111216',
        fontSize: 19,
        lineHeight: 24,
        fontWeight: '700',
    },
    rotuloMetrica: { marginTop: 1, color: '#7A7C7E', fontSize: 12 },
    notaResumo: { marginTop: 5, color: '#77797B', fontSize: 11 },
    tituloListaLinha: {
        minHeight: 31,
        marginTop: 35,
        marginBottom: 22,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    tituloLista: {
        color: '#111216',
        fontSize: 22,
        fontWeight: '700',
        letterSpacing: -0.6,
    },
    botaoExportar: { paddingVertical: 5, paddingLeft: 10 },
    textoExportar: { color: '#77797B', fontSize: 14, fontWeight: '600' },
    linhaVenda: {
        minHeight: 64,
        paddingLeft: 16,
        paddingRight: 17,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
    },
    primeiraLinha: { borderTopLeftRadius: 28, borderTopRightRadius: 28 },
    ultimaLinha: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
    iconePagamento: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F0F1EF',
    },
    simboloPagamento: { color: '#141519', fontSize: 23, fontWeight: '600' },
    conteudoVenda: {
        minWidth: 0,
        height: 64,
        flex: 1,
        justifyContent: 'center',
        marginLeft: 16,
    },
    separador: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: '#E8E9E6',
    },
    descricaoVenda: {
        color: '#15161A',
        fontSize: 16,
        lineHeight: 21,
        letterSpacing: -0.25,
    },
    metadadosLinha: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metadadosVenda: {
        flexShrink: 1,
        color: '#7A7C7E',
        fontSize: 12,
        lineHeight: 19,
    },
    etiquetaStatus: {
        overflow: 'hidden',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 14,
        fontSize: 11,
        fontWeight: '600',
    },
    etiquetaValida: { color: '#326342', backgroundColor: '#E7F2E9' },
    etiquetaCancelada: { color: '#AA2032', backgroundColor: '#FCEBED' },
    valorVenda: {
        marginLeft: 7,
        color: '#111216',
        fontSize: 15,
        fontWeight: '700',
    },
    valorCancelado: { color: '#818385', textDecorationLine: 'line-through' },
    setaVenda: {
        width: 14,
        marginLeft: 8,
        color: '#B1B3B3',
        fontSize: 27,
        lineHeight: 30,
        textAlign: 'right',
    },
    observacao: { marginTop: 17, color: '#7A7C7E', fontSize: 14, lineHeight: 19 },
    estado: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 28,
    },
    textoEstado: { marginTop: 12, color: '#77797B', fontSize: 14 },
    erro: {
        marginBottom: 16,
        color: '#9E2432',
        fontSize: 14,
        textAlign: 'center',
    },
    faixaErro: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        color: '#9E2432',
        backgroundColor: '#FCEBED',
        fontSize: 12,
    },
    listaVazia: { padding: 24, borderRadius: 24, backgroundColor: '#FFFFFF' },
    textoListaVazia: { color: '#7A7C7E', fontSize: 14, textAlign: 'center' },
    paginacao: {
        marginTop: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    botaoPagina: {
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 12,
        backgroundColor: '#FFFFFF',
    },
    desabilitado: { opacity: 0.4 },
    textoPaginacao: { color: '#77797B', fontSize: 12 },
    fundoModal: {
        flex: 1,
        justifyContent: 'flex-end',
        padding: 16,
        backgroundColor: 'rgba(0, 0, 0, 0.38)',
    },
    modal: {
        paddingHorizontal: 20,
        paddingTop: 22,
        paddingBottom: 20,
        borderRadius: 26,
        backgroundColor: '#FFFFFF',
    },
    cabecalhoModal: {
        marginBottom: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    rolagemModal: { flexGrow: 0, flexShrink: 1, borderRadius: 26 },
    tituloModal: { flexShrink: 1, color: '#111216', fontSize: 19, fontWeight: '700' },
    alvoFechar: { minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center' },
    fecharModal: { color: '#737577', fontSize: 14 },
    rotuloFiltro: {
        marginBottom: 9,
        color: '#77797B',
        fontSize: 13,
        fontWeight: '600',
    },
    opcaoFiltro: {
        minHeight: 32,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
    },
    radio: { color: '#111216', fontSize: 18, lineHeight: 22 },
    textoOpcao: { color: '#27282B', fontSize: 14 },
    botaoAplicar: {
        minHeight: 47,
        marginTop: 12,
        paddingHorizontal: 18,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#111216',
    },
    textoBotaoAplicar: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
    detalheConteudo: { gap: 10 },
    detalheDescricao: { color: '#111216', fontSize: 17, fontWeight: '600' },
    detalheLinha: { color: '#77797B', fontSize: 14 },
    detalheTotal: {
        marginTop: 5,
        color: '#111216',
        fontSize: 20,
        fontWeight: '700',
    },
});
