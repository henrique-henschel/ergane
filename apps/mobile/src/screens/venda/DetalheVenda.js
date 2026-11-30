import { useMemo } from 'react';
import {
    SafeAreaView,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import CabecalhoVenda from '../../components/CabecalhoVenda';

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

export default function DetalheVenda({
    venda,
    onVoltar,
    onInformarRecebimento,
    onCompartilhar,
}) {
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
        if (onCompartilhar) {
            onCompartilhar(venda);
            return;
        }

        await Share.share({
            title: `Venda #${identificador}`,
            message: `Venda #${identificador} · ${formatarPreco(total)}`,
        });
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.conteudo}
                showsVerticalScrollIndicator={false}>
                <CabecalhoVenda
                    titulo={`Venda #${identificador}`}
                    onVoltar={onVoltar}
                    acaoDireita="compartilhar"
                    onAcaoDireita={compartilhar}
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
                    <Text style={styles.totalVenda}>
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
                        cor="#F3ECFB"
                        tinta="#5E3391"
                        titulo={formaPagamento(venda)}
                        valor={venda.condicaoPagamento ?? '—'}
                    />
                    <LinhaPagamento
                        icone="↙"
                        cor="#E7F6DC"
                        tinta="#1E5A12"
                        titulo="Recebido até agora"
                        valor={saldoConhecido ? formatarPreco(recebido) : '—'}
                    />
                    <LinhaPagamento
                        icone="⚠"
                        cor="#FFF1DF"
                        tinta="#7A4200"
                        titulo="Falta receber"
                        valor={saldoConhecido ? formatarPreco(falta) : '—'}
                        ultimo
                    />
                </View>
            </ScrollView>

            <View style={styles.rodape}>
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
        </SafeAreaView>
    );
}

function LinhaPagamento({ icone, cor, tinta, titulo, valor, ultimo }) {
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

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F2F3F0' },
    conteudo: { paddingHorizontal: 21, paddingTop: 10, paddingBottom: 14 },
    cartaoVenda: {
        minHeight: 176,
        marginTop: 16,
        paddingHorizontal: 18,
        paddingVertical: 18,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    seloReceber: {
        marginBottom: 8,
        overflow: 'hidden',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        color: '#5E3391',
        backgroundColor: '#F3ECFB',
        fontSize: 11,
        fontWeight: '700',
    },
    totalVenda: {
        color: '#111216',
        fontSize: 38,
        lineHeight: 44,
        fontWeight: '700',
        letterSpacing: -1.5,
    },
    centavos: { color: '#A4A6A6', fontWeight: '500' },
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
        backgroundColor: '#D6E6FF',
    },
    avatarTexto: { color: '#1D4E89', fontSize: 10, fontWeight: '700' },
    nomeCliente: { color: '#111216', fontSize: 13, fontWeight: '700' },
    registroInfo: {
        marginTop: 6,
        color: '#7A7C7E',
        fontSize: 11,
        textAlign: 'center',
    },
    tituloSecao: {
        marginTop: 25,
        marginBottom: 10,
        color: '#111216',
        fontSize: 17,
        fontWeight: '700',
    },
    cardItens: {
        overflow: 'hidden',
        paddingHorizontal: 14,
        borderRadius: 25,
        backgroundColor: '#FFFFFF',
    },
    linhaItem: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    separador: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: '#ECEEEA',
    },
    iconeItem: {
        width: 36,
        height: 36,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#EFE6FB',
    },
    iconeItemTexto: { color: '#5E3391', fontSize: 19 },
    dadosItem: { minWidth: 0, flex: 1 },
    nomeItem: { color: '#111216', fontSize: 13, fontWeight: '500' },
    quantidadeItem: { marginTop: 2, color: '#7A7C7E', fontSize: 11 },
    valorItem: {
        marginLeft: 5,
        color: '#111216',
        fontSize: 13,
        fontWeight: '700',
    },
    cardPagamento: {
        overflow: 'hidden',
        paddingHorizontal: 14,
        borderRadius: 24,
        backgroundColor: '#FFFFFF',
    },
    linhaPagamento: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    ultimaPagamento: { minHeight: 58 },
    iconePagamento: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconePagamentoTexto: { fontSize: 17, fontWeight: '700' },
    rotuloPagamento: { minWidth: 0, flex: 1, color: '#111216', fontSize: 13 },
    valorPagamento: {
        marginLeft: 4,
        color: '#111216',
        fontSize: 12,
        fontWeight: '700',
    },
    valorFalta: { color: '#111216' },
    rodape: {
        paddingHorizontal: 21,
        paddingTop: 8,
        paddingBottom: 12,
        backgroundColor: '#F2F3F0',
    },
    botaoRecebimento: {
        minHeight: 50,
        borderRadius: 27,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: '#111216',
    },
    botaoDesativado: { opacity: 0.45 },
    iconeBotao: { color: '#B9EE8C', fontSize: 17, fontWeight: '700' },
    textoBotao: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
