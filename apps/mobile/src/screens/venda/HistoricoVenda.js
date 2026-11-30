import { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, numero, raio, tipo } from '../../../theme';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';
import { Icone } from '../acesso/componentes';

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
    const centavos = paraCentavos(valor);
    return centavos === null ? '—' : formatarCentavos(centavos);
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
    const tema = useTema();
    const styles = useEstilos();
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
            onExportar(registros, resultado, filtros);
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
        (total, venda) => total + (paraCentavos(venda.valor) ?? 0),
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
                        <Icone nome="back" cor={tema.tinta} />
                    </TouchableOpacity>
                    <Text accessibilityRole="header" numberOfLines={1} style={styles.titulo}>Vendas</Text>
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel="Filtrar vendas"
                        style={styles.botaoRedondo}
                        onPress={abrirFiltros}>
                        <Icone nome="filter" cor={tema.tinta} />
                    </TouchableOpacity>
                </View>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.rolagemPeriodos}
                    contentContainerStyle={styles.periodos}>
                    {periodos.map((item) => {
                        const ativo = periodoAtivo === item.id;
                        return (
                            <TouchableOpacity
                                key={item.id}
                                accessibilityRole="button"
                                accessibilityState={{ selected: ativo }}
                                style={[styles.botaoPeriodo, ativo && styles.periodoAtivo]}
                                onPress={() => {
                                    setPeriodoAtivo(item.id);
                                    setPagina(0);
                                }}>
                                <Text numberOfLines={1} maxFontSizeMultiplier={1.3}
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
                        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={styles.valorMetrica}>
                            {formatarCentavos(valorValido)}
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
                        accessibilityRole="button"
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
            <View style={[styles.cabecalho, styles.conteudo]}>
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Voltar"
                    style={styles.botaoRedondo}
                    onPress={onVoltar}>
                    <Icone nome="back" cor={tema.tinta} />
                </TouchableOpacity>
                <Text accessibilityRole="header" numberOfLines={1} style={styles.titulo}>Vendas</Text>
                <View style={styles.espacoCabecalho} />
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
                    <Icone nome={cancelada ? 'close' : venda.detalhada ? 'order' : 'clock'} cor={tema.tinta} />
                </View>
                <View style={[styles.conteudoVenda, index > 0 && styles.separador]}>
                    <Text style={styles.descricaoVenda} numberOfLines={1}>
                        Venda #{idCurto(venda.id)}
                    </Text>
                    <View style={styles.metadadosLinha}>
                        <Text
                            numberOfLines={1}
                            maxFontSizeMultiplier={1.3}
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
                <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.valorVenda, cancelada && styles.valorCancelado]}>
                    {preco(venda.valor)}
                </Text>
                <Icone nome="chev" tamanho={tipo.selo.lineHeight} cor={tema.tintaMuitoFraca} />
            </TouchableOpacity>
        );
    }

    function renderizarRodape() {
        return (
            <View>
                {paginas > 1 && (
                    <View style={styles.paginacao}>
                        <TouchableOpacity
                            accessibilityRole="button"
                            disabled={pagina === 0 || carregando}
                            style={[
                                styles.botaoPagina,
                                (pagina === 0 || carregando) && styles.desabilitado,
                            ]}
                            onPress={() => setPagina((valor) => Math.max(0, valor - 1))}>
                            <Text style={styles.textoBotaoPagina}>Anterior</Text>
                        </TouchableOpacity>
                        <Text style={styles.textoPaginacao}>
                            {pagina + 1} de {paginas}
                        </Text>
                        <TouchableOpacity
                            accessibilityRole="button"
                            disabled={pagina + 1 >= paginas || carregando}
                            style={[
                                styles.botaoPagina,
                                (pagina + 1 >= paginas || carregando) && styles.desabilitado,
                            ]}
                            onPress={() =>
                                setPagina((valor) => Math.min(paginas - 1, valor + 1))
                            }>
                            <Text style={styles.textoBotaoPagina}>Próxima</Text>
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
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selecionado === opcao.valor }}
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
            <View style={styles.container}>
                {renderizarCabecalhoEstado()}
                <View style={styles.estado}>
                    <ActivityIndicator size="large" color={tema.tinta} />
                    <Text style={styles.textoEstado}>Carregando vendas…</Text>
                </View>
            </View>
        );
    }

    if (erro && !resultado) {
        return (
            <View style={styles.container}>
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
            </View>
        );
    }

    return (
        <View style={styles.container}>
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
                contentContainerStyle={[styles.conteudo, { paddingBottom: Math.max(espaco.x6, bottom) }]}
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
                            <ActivityIndicator size="large" color={tema.tinta} />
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
        </View>
    );
}

const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
    container: { flex: 1, backgroundColor: tema.fundo },
    conteudo: { paddingHorizontal: grade.margem },
    cabecalho: {
        minHeight: medida.cabecalho,
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaco.x2,
    },
    botaoRedondo: {
        width: medida.botaoIcone, height: medida.botaoIcone,
        borderRadius: raio.r24, alignItems: 'center', justifyContent: 'center', backgroundColor: tema.superficie,
    },
    espacoCabecalho: { width: medida.botaoIcone },
    titulo: { ...tipo.secao, color: tema.tinta, flex: 1, minWidth: 0, textAlign: 'center' },
    rolagemPeriodos: { marginHorizontal: -grade.margem },
    periodos: { gap: espaco.x2, paddingHorizontal: grade.margem, paddingTop: espaco.x6 },
    botaoPeriodo: {
        minHeight: medida.chip, paddingHorizontal: espaco.x4,
        borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center', backgroundColor: tema.superficie,
    },
    periodoAtivo: { backgroundColor: tema.selecao },
    textoPeriodo: { ...tipo.apoioForte, color: tema.tintaSuave },
    textoPeriodoAtivo: { color: tema.selecaoTexto },
    resumo: {
        minHeight: medida.linha + espaco.x4,
        marginTop: espaco.x6,
        padding: espaco.x4,
        gap: espaco.x3,
        borderRadius: raio.r28,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: tema.superficie,
    },
    metrica: { flex: 1, minWidth: 0 },
    valorMetrica: { ...tipo.secao, ...numero, color: tema.tinta },
    rotuloMetrica: { ...tipo.apoio, color: tema.tintaFraca },
    notaResumo: { ...tipo.apoio, marginTop: espaco.x2, color: tema.tintaFraca },
    tituloListaLinha: {
        minHeight: medida.alvoMinimo,
        marginTop: espaco.x6,
        marginBottom: espaco.x3,
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaco.x2,
    },
    tituloLista: { ...tipo.secao, color: tema.tinta, flex: 1, minWidth: 0 },
    botaoExportar: { minHeight: medida.alvoMinimo, justifyContent: 'center' },
    textoExportar: { ...tipo.apoioForte, color: tema.tintaSuave },
    linhaVenda: {
        minHeight: medida.linha, paddingHorizontal: espaco.x4, gap: espaco.x2,
        flexDirection: 'row', alignItems: 'center', backgroundColor: tema.superficie,
    },
    primeiraLinha: { borderTopLeftRadius: raio.r28, borderTopRightRadius: raio.r28 },
    ultimaLinha: { borderBottomLeftRadius: raio.r28, borderBottomRightRadius: raio.r28 },
    iconePagamento: {
        width: medida.lead, height: medida.lead, borderRadius: raio.r20,
        alignItems: 'center', justifyContent: 'center', backgroundColor: tema.preenchimento,
    },
    conteudoVenda: {
        minWidth: 0, minHeight: medida.linha, paddingVertical: espaco.x2,
        flex: 1, justifyContent: 'center', marginLeft: espaco.x2,
    },
    separador: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tema.linha },
    descricaoVenda: { ...tipo.corpo, color: tema.tinta },
    metadadosLinha: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
    metadadosVenda: { ...tipo.apoio, ...numero, color: tema.tintaFraca, flexShrink: 1 },
    etiquetaStatus: {
        ...tipo.selo, overflow: 'hidden', paddingHorizontal: espaco.x2, paddingVertical: StyleSheet.hairlineWidth, borderRadius: raio.r12,
    },
    etiquetaValida: { color: tema.sucesso[1], backgroundColor: tema.sucesso[0] },
    etiquetaCancelada: { color: tema.erro[1], backgroundColor: tema.erro[0] },
    valorVenda: { ...tipo.corpoForte, ...numero, color: tema.tinta, flexShrink: 0 },
    valorCancelado: { color: tema.tintaFraca, textDecorationLine: 'line-through' },
    observacao: { ...tipo.apoio, color: tema.tintaSuave, marginTop: espaco.x4 },
    estado: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espaco.x6 },
    textoEstado: { ...tipo.corpo, color: tema.tintaSuave, marginTop: espaco.x3 },
    erro: { ...tipo.corpo, color: tema.textoErro, marginBottom: espaco.x4, textAlign: 'center' },
    faixaErro: { ...tipo.apoio, color: tema.erro[1], backgroundColor: tema.erro[0], paddingHorizontal: espaco.x5, paddingVertical: espaco.x2 },
    listaVazia: { padding: espaco.x6, borderRadius: raio.r28, backgroundColor: tema.superficie },
    textoListaVazia: { ...tipo.corpo, color: tema.tintaSuave, textAlign: 'center' },
    paginacao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: espaco.x3 },
    botaoPagina: {
        minHeight: medida.alvoMinimo, justifyContent: 'center', paddingHorizontal: espaco.x3,
        borderRadius: raio.r12, backgroundColor: tema.superficie,
    },
    desabilitado: { opacity: 0.4 },
    textoBotaoPagina: { ...tipo.apoioForte, color: tema.tinta },
    textoPaginacao: { ...tipo.apoio, ...numero, color: tema.tintaSuave },
    fundoModal: { flex: 1, justifyContent: 'flex-end', padding: espaco.x4, backgroundColor: tema.sobreposicao },
    modal: { padding: espaco.x5, borderRadius: raio.r28, backgroundColor: tema.superficie },
    cabecalhoModal: { marginBottom: espaco.x4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    rolagemModal: { flexGrow: 0, flexShrink: 1, borderRadius: raio.r28 },
    tituloModal: { ...tipo.secao, color: tema.tinta, flexShrink: 1 },
    alvoFechar: { minWidth: medida.botaoIcone, minHeight: medida.botaoIcone, justifyContent: 'center', alignItems: 'center' },
    fecharModal: { ...tipo.apoioForte, color: tema.tintaSuave },
    rotuloFiltro: { ...tipo.apoioForte, color: tema.tintaSuave, marginBottom: espaco.x2 },
    opcaoFiltro: { minHeight: medida.alvoMinimo, flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
    radio: { ...tipo.secao, color: tema.tinta },
    textoOpcao: { ...tipo.corpo, color: tema.tinta },
    botaoAplicar: {
        minHeight: medida.botaoMedio, marginTop: espaco.x3, paddingHorizontal: espaco.x4,
        borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center', backgroundColor: tema.cta,
    },
    textoBotaoAplicar: { ...tipo.corpoForte, color: tema.ctaTexto },
    detalheConteudo: { gap: espaco.x3 },
    detalheDescricao: { ...tipo.corpoForte, color: tema.tinta },
    detalheLinha: { ...tipo.corpo, color: tema.tintaSuave },
    detalheTotal: { ...tipo.secao, ...numero, color: tema.tinta, marginTop: espaco.x1 },
}));
