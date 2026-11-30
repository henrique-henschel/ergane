import { useMemo, useState } from 'react';
import {
    Alert,
    Linking,
    Platform,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, numero, raio, tipo } from '../../../theme';
import CabecalhoVenda from '../../components/CabecalhoVenda';
import LocalizacaoDaVenda from '../../components/LocalizacaoDaVenda';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { paraCentavos } from '../../utils/dinheiro';
import { Icone } from '../acesso/componentes';
import CancelarVenda from './CancelarVenda';

function formatarPreco(valor = 0) {
    return `R$ ${Number(valor ?? 0)
        .toFixed(2)
        .replace('.', ',')}`;
}

function idExibicao(venda) {
    if (venda.numeroExibicao ?? venda.numero ?? venda.registro) {
        return venda.numeroExibicao ?? venda.numero ?? venda.registro;
    }
    return String(venda.id ?? '').slice(-4);
}

function dataExibicao(data, hora) {
    if (!data) return hora ?? '';
    const [ano, mes, dia] = String(data).slice(0, 10).split('-').map(Number);
    const dataLocal = new Date(ano, (mes || 1) - 1, dia || 1);
    const diaSemana = dataLocal.toLocaleDateString('pt-BR', { weekday: 'long' });
    const horaCurta = hora ? String(hora).slice(0, 5) : '';
    return `${diaSemana}, ${String(dia).padStart(2, '0')}/${String(mes).padStart(
        2,
        '0'
    )}${horaCurta ? ` · ${horaCurta}` : ''}`;
}

function valorItem(item) {
    if (item.total ?? item.valorTotal)
        return Number(item.total ?? item.valorTotal);
    return Number(item.quantidade ?? 0) * Number(item.precoUnitario ?? 0);
}

function formaPagamento(venda) {
    if (venda.descricaoPagamento) return venda.descricaoPagamento;
    if (!venda.formaPagamentoInformada) return 'Não informado';
    const nomes = {
        DINHEIRO: 'Dinheiro',
        PIX: 'Pix',
        CARTAO_DEBITO: 'Cartão de débito',
        CARTAO_CREDITO: 'Cartão de crédito',
        OUTRA: 'Outra forma',
    };
    return nomes[venda.formaPagamentoInformada] ?? 'Não informado';
}

function abrirLocalizacaoNoMapa({ latitude, longitude }) {
    Alert.alert('Abrir no mapa?', 'O aplicativo de mapas receberá a localização desta venda.', [
        { text: 'Cancelar', style: 'cancel' },
        {
            text: 'Abrir mapa',
            onPress: () => Linking.openURL(`geo:${latitude},${longitude}?q=${latitude},${longitude}`)
                .catch(() => Alert.alert('Mapa indisponível', 'Não foi possível abrir um aplicativo de mapas.')),
        },
    ]);
}

export default function DetalheVenda({
    venda,
    onVoltar,
    onInformarRecebimento,
    onCompartilhar,
}) {
    const tema = useTema();
    const styles = useEstilos();
    const [cancelando, setCancelando] = useState(false);
    const [erroRecibo, setErroRecibo] = useState(null);
    const { bottom } = useSafeAreaInsets();
    const total = Number(
        venda.totalRegistrado ?? venda.total ?? venda.valor ?? 0
    );
    const [inteiro, centavos] = formatarPreco(total)
        .replace('R$ ', '')
        .split(',');
    const recebidoApi = venda.totalRecebido ?? venda.valorRecebido;
    const saldoApi = venda.saldoEmAberto ?? venda.valorFaltaReceber;
    const saldoConhecido = saldoApi != null || recebidoApi != null;
    const recebido = Number(recebidoApi ?? 0);
    const vendaCancelada = venda.situacao === 'CANCELADA';
    const falta = Number(
        saldoApi ?? (recebidoApi != null ? Math.max(total - recebido, 0) : 0)
    );
    const cliente = venda.clienteNome ?? venda.cliente?.nome;
    const itens = venda.itens ?? [];
    const identificador = idExibicao(venda);
    const quando = useMemo(
        () =>
            dataExibicao(
                venda.dataOcorrencia ?? venda.data,
                venda.horaOcorrencia ?? venda.hora
            ),
        [venda.dataOcorrencia, venda.data, venda.horaOcorrencia, venda.hora]
    );

    async function compartilhar() {
        setErroRecibo(null);
        try {
            if (onCompartilhar) {
                await onCompartilhar(venda);
                return;
            }
            await Share.share({
                title: `Venda #${identificador}`,
                message: `Venda #${identificador} · ${formatarPreco(total)}`,
            });
        } catch {
            setErroRecibo('Não foi possível compartilhar o recibo neste dispositivo.');
        }
    }

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.conteudo}
                showsVerticalScrollIndicator={false}>
                <CabecalhoVenda
                    titulo={`Venda #${identificador}`}
                    onVoltar={onVoltar}
                    acaoDireita="compartilhar"
                    onAcaoDireita={compartilhar}
                    tema={tema}
                />

                <View style={styles.cartaoVenda}>
                    <Text style={styles.seloReceber}>
                        {vendaCancelada
                            ? 'Cancelada'
                            : !saldoConhecido
                                ? 'Saldo não informado'
                                : falta > 0
                                    ? 'A receber'
                                    : 'Recebida'}
                    </Text>
                    <Text style={styles.totalVenda} maxFontSizeMultiplier={1.2}>
                        R$ {inteiro}
                        <Text style={styles.centavos}>,{centavos}</Text>
                    </Text>
                    <View style={styles.clienteLinha}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarTexto}>
                                {String(cliente ?? '—')
                                    .split(' ')
                                    .map((parte) => parte[0])
                                    .join('')
                                    .slice(0, 2)
                                    .toUpperCase()}
                            </Text>
                        </View>
                        <Text style={styles.nomeCliente}>
                            {cliente ?? 'Cliente não informado'}
                        </Text>
                    </View>
                    <Text style={styles.registroInfo} numberOfLines={1}>
                        {quando}
                        {venda.registradaPor
                            ? ` · registrada por ${venda.registradaPor}`
                            : ''}
                    </Text>
                </View>

                <Text style={styles.tituloSecao}>Itens</Text>
                <View style={styles.cardItens}>
                    {itens.length ? (
                        itens.map((item, index) => (
                            <View
                                key={item.id ?? `${item.nome}-${index}`}
                                style={[styles.linhaItem, index > 0 && styles.separador]}>
                                <View style={styles.iconeItem}>
                                    <Text style={styles.iconeItemTexto}>▤</Text>
                                </View>
                                <View style={styles.dadosItem}>
                                    <Text style={styles.nomeItem} numberOfLines={1}>
                                        {item.nome ?? 'Item da venda'}
                                    </Text>
                                    <Text style={styles.quantidadeItem} numberOfLines={1}>
                                        {item.quantidade ?? 1} ×{' '}
                                        {formatarPreco(item.precoUnitario ?? 0)}
                                    </Text>
                                </View>
                                <Text style={styles.valorItem}>
                                    {formatarPreco(valorItem(item))}
                                </Text>
                            </View>
                        ))
                    ) : (
                        <View style={styles.linhaItem}>
                            <View style={styles.iconeItem}>
                                <Text style={styles.iconeItemTexto}>▤</Text>
                            </View>
                            <View style={styles.dadosItem}>
                                <Text style={styles.nomeItem}>
                                    Itens sem detalhe disponível
                                </Text>
                            </View>
                            <Text style={styles.valorItem}>{formatarPreco(total)}</Text>
                        </View>
                    )}
                </View>

                <Text style={styles.tituloSecao}>Pagamento</Text>
                <View style={styles.cardPagamento}>
                    <LinhaPagamento
                        icone="◷"
                        cor={tema.info[0]}
                        tinta={tema.info[1]}
                        titulo={formaPagamento(venda)}
                        valor={venda.condicaoPagamento ?? '—'}
                    />
                    <LinhaPagamento
                        icone="↙"
                        cor={tema.sucesso[0]}
                        tinta={tema.sucesso[1]}
                        titulo="Recebido até agora"
                        valor={saldoConhecido ? formatarPreco(recebido) : '—'}
                    />
                    <LinhaPagamento
                        icone="⚠"
                        cor={tema.atencao[0]}
                        tinta={tema.atencao[1]}
                        titulo="Falta receber"
                        valor={saldoConhecido ? formatarPreco(falta) : '—'}
                        ultimo
                    />
                </View>
                <Text style={styles.tituloSecao}>Ações</Text>
                <View style={styles.cardItens}>
                    <AcaoVenda icone="share" rotulo="Enviar recibo" onPress={compartilhar} />
                    {!vendaCancelada && (
                        <AcaoVenda icone="close" rotulo="Cancelar venda" onPress={() => setCancelando(true)} destrutiva />
                    )}
                </View>
                {erroRecibo && <Text accessibilityLiveRegion="polite" style={[tipo.apoio, styles.erro]}>{erroRecibo}</Text>}
                <View style={styles.localizacao}>
                    <LocalizacaoDaVenda
                        registrada={Boolean(venda.localizacao)}
                        mensagem={venda.localizacao ? 'Localização registrada pelo dispositivo.' : 'Localização não registrada.'}
                        rotuloAcao="Abrir no mapa"
                        onAcao={venda.localizacao && Platform.OS === 'android'
                            ? () => abrirLocalizacaoNoMapa(venda.localizacao) : undefined}
                    />
                </View>
            </ScrollView>

            <View style={[styles.rodape, { paddingBottom: Math.max(bottom, espaco.x6) }]}>
                <TouchableOpacity
                    accessibilityRole="button"
                    disabled={vendaCancelada || (saldoConhecido && falta <= 0)}
                    style={[
                        styles.botaoRecebimento,
                        (vendaCancelada || (saldoConhecido && falta <= 0)) && styles.botaoDesativado,
                    ]}
                    onPress={() => onInformarRecebimento?.(venda)}>
                    <Text style={styles.iconeBotao}>↙</Text>
                    <Text style={styles.textoBotao}>Informar recebimento</Text>
                </TouchableOpacity>
            </View>
            {cancelando && (
                <CancelarVenda
                    numeroVenda={identificador}
                    recebidoCentavos={paraCentavos(recebidoApi)}
                    onFechar={() => setCancelando(false)}
                />
            )}
        </View>
    );
}

function AcaoVenda({ icone, rotulo, onPress, destrutiva = false }) {
    const tema = useTema();
    const styles = useEstilos();
    const [fundo, tinta] = destrutiva ? tema.erro : [tema.preenchimento, tema.tinta];
    return (
        <Pressable accessibilityRole="button" onPress={onPress} style={[styles.linhaItem, destrutiva && styles.separador]}>
            <View style={[styles.iconePagamento, { backgroundColor: fundo }]}>
                <Icone nome={icone} cor={tinta} />
            </View>
            <Text style={[tipo.corpoForte, styles.dadosItem, { color: tinta }]}>{rotulo}</Text>
            <Icone nome="chev" cor={tema.tintaFraca} />
        </Pressable>
    );
}

function LinhaPagamento({ icone, cor, tinta, titulo, valor, ultimo }) {
    const styles = useEstilos();
    return (
        <View style={[styles.linhaPagamento, ultimo && styles.ultimaPagamento]}>
            <View style={[styles.iconePagamento, { backgroundColor: cor }]}>
                <Text style={[styles.iconePagamentoTexto, { color: tinta }]}>
                    {icone}
                </Text>
            </View>
            <Text style={styles.rotuloPagamento} numberOfLines={1}>
                {titulo}
            </Text>
            <Text style={[styles.valorPagamento, ultimo && styles.valorFalta]}>
                {valor}
            </Text>
        </View>
    );
}

const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
    container: { flex: 1, backgroundColor: tema.fundo },
    conteudo: { paddingHorizontal: grade.margem, paddingTop: espaco.x2, paddingBottom: espaco.x4 },
    localizacao: { marginTop: grade.secaoTopo },
    erro: { marginTop: espaco.x2, color: tema.textoErro },
    cartaoVenda: {
        minHeight: 176,
        marginTop: espaco.x6,
        padding: espaco.x6,
        borderRadius: raio.r28,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tema.superficie,
    },
    seloReceber: {
        ...tipo.selo,
        marginBottom: espaco.x2,
        overflow: 'hidden',
        paddingHorizontal: espaco.x3,
        paddingVertical: espaco.x1,
        borderRadius: raio.pilula,
        color: tema.info[1],
        backgroundColor: tema.info[0],
    },
    totalVenda: {
        ...tipo.dinheiro,
        color: tema.tinta,
    },
    centavos: { color: tema.tintaFraca },
    clienteLinha: {
        marginTop: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    avatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tema.azul[0],
    },
    avatarTexto: { ...tipo.navAtivo, color: tema.azul[1] },
    nomeCliente: { ...tipo.apoioForte, color: tema.tinta, flexShrink: 1 },
    registroInfo: {
        ...tipo.apoio,
        marginTop: espaco.x2,
        color: tema.tintaSuave,
        textAlign: 'center',
    },
    tituloSecao: {
        ...tipo.secao,
        marginTop: grade.secaoTopo,
        marginBottom: grade.secaoConteudo,
        color: tema.tinta,
    },
    cardItens: {
        overflow: 'hidden',
        paddingHorizontal: espaco.x4,
        borderRadius: raio.r28,
        backgroundColor: tema.superficie,
    },
    linhaItem: {
        minHeight: medida.linha,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    separador: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: tema.linha,
    },
    iconeItem: {
        width: medida.lead,
        height: medida.lead,
        borderRadius: raio.r12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tema.info[0],
    },
    iconeItemTexto: { ...tipo.corpoForte, color: tema.info[1] },
    dadosItem: { minWidth: 0, flex: 1 },
    nomeItem: { ...tipo.corpo, color: tema.tinta },
    quantidadeItem: { ...tipo.apoio, ...numero, color: tema.tintaSuave },
    valorItem: {
        ...tipo.corpoForte,
        ...numero,
        color: tema.tinta,
    },
    cardPagamento: {
        overflow: 'hidden',
        paddingHorizontal: espaco.x4,
        borderRadius: raio.r28,
        backgroundColor: tema.superficie,
    },
    linhaPagamento: {
        minHeight: medida.linha,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    ultimaPagamento: { minHeight: medida.linha },
    iconePagamento: {
        width: medida.lead,
        height: medida.lead,
        borderRadius: raio.pilula,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconePagamentoTexto: tipo.corpoForte,
    rotuloPagamento: { ...tipo.corpo, minWidth: 0, flex: 1, color: tema.tinta },
    valorPagamento: {
        ...tipo.apoioForte,
        ...numero,
        color: tema.tinta,
    },
    valorFalta: { color: tema.tinta },
    rodape: {
        paddingHorizontal: grade.margem,
        paddingTop: espaco.x2,
        backgroundColor: tema.fundo,
    },
    botaoRecebimento: {
        minHeight: medida.botao,
        borderRadius: raio.pilula,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: tema.cta,
    },
    botaoDesativado: { opacity: 0.45 },
    iconeBotao: { ...tipo.corpoForte, color: tema.ctaIcone },
    textoBotao: { ...tipo.corpoForte, color: tema.ctaTexto },
}));
