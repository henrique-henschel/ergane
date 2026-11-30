import { useMemo, useRef, useState } from 'react';
import { useProtegerFormulario } from '../../hooks/useProtegerFormulario';
import {
    Alert,
    Keyboard,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CabecalhoVenda from '../../components/CabecalhoVenda';

const formas = [
    { rotulo: 'Pix', valor: 'PIX' },
    { rotulo: 'Dinheiro', valor: 'DINHEIRO' },
    { rotulo: 'Débito', valor: 'CARTAO_DEBITO' },
    { rotulo: 'Crédito', valor: 'CARTAO_CREDITO' },
    { rotulo: 'Outra', valor: 'OUTRA' },
    { rotulo: 'Não sei', valor: null },
];
const datas = ['Hoje', 'Ontem', 'Outra data'];

function preco(valor = 0) {
    return `R$ ${Number(valor ?? 0)
        .toFixed(2)
        .replace('.', ',')}`;
}

function formatarCampo(valor) {
    return Number(valor ?? 0)
        .toFixed(2)
        .replace('.', ',');
}

function lerValor(texto) {
    const digitos = String(texto ?? '').replace(/\D/g, '');
    return digitos ? Number(digitos) / 100 : 0;
}

function dataParaIso(data) {
    const [dia, mes, ano] = String(data).split('/').map(Number);
    if (!dia || !mes || !ano || ano < 1900 || mes > 12) return null;
    const validacao = new Date(ano, mes - 1, dia);
    if (
        validacao.getFullYear() !== ano ||
        validacao.getMonth() !== mes - 1 ||
        validacao.getDate() !== dia
    )
        return null;
    return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(
        2,
        '0'
    )}`;
}

function iniciais(nome) {
    return String(nome ?? '—')
        .trim()
        .split(/\s+/)
        .map((parte) => parte[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

export default function InformarRecebimento({
    venda,
    onVoltar,
    onRecebimentoRegistrado,
    onConfirmarRecebimento,
}) {
    const total = Number(
        venda.totalRegistrado ?? venda.total ?? venda.valor ?? 0
    );
    const recebidoApi = venda.totalRecebido ?? venda.valorRecebido;
    const saldoApi = venda.saldoEmAberto ?? venda.valorFaltaReceber;
    const saldoConhecido = saldoApi != null || recebidoApi != null;
    const jaRecebido = Number(recebidoApi ?? 0);
    const faltaAgora = Number(
        saldoApi ?? (recebidoApi != null ? Math.max(total - jaRecebido, 0) : 0)
    );
    const nomeCliente = venda.clienteNome ?? venda.cliente?.nome;
    const numeroVenda =
        venda.numeroExibicao ?? venda.numero ?? String(venda.id ?? '').slice(-4);
    const [valorInicial] = useState(() =>
        saldoConhecido ? formatarCampo(faltaAgora) : ''
    );
    const [valorDigitado, setValorDigitado] = useState(valorInicial);
    const [formaSelecionada, setFormaSelecionada] = useState(null);
    const [dataSelecionada, setDataSelecionada] = useState('Hoje');
    const [dataPersonalizada, setDataPersonalizada] = useState('');
    const [enviando, setEnviando] = useState(false);
    const envioEmAndamento = useRef(false);
    const liberarSaida = useProtegerFormulario({
        alterado: valorDigitado !== valorInicial || formaSelecionada !== null
            || dataSelecionada !== 'Hoje' || dataPersonalizada !== '',
        ocupado: enviando,
    });

    const valorRecebido = lerValor(valorDigitado);
    const vaiFaltar = useMemo(
        () => Math.max(faltaAgora - valorRecebido, 0),
        [faltaAgora, valorRecebido]
    );
    const valorExcedido = valorRecebido > faltaAgora;

    function definirValor(valor) {
        setValorDigitado(formatarCampo(Math.min(Math.max(valor, 0), faltaAgora)));
    }

    function calcularData() {
        if (dataSelecionada === 'Outra data') {
            return dataParaIso(dataPersonalizada);
        }

        const data = new Date();
        data.setHours(12, 0, 0, 0);
        if (dataSelecionada === 'Ontem') data.setDate(data.getDate() - 1);
        return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(
            2,
            '0'
        )}-${String(data.getDate()).padStart(2, '0')}`;
    }

    async function confirmar() {
        if (envioEmAndamento.current) return;
        if (!saldoConhecido) {
            Alert.alert(
                'Saldo indisponível',
                'A API ainda não informa o valor já recebido nem o saldo em aberto desta venda.'
            );
            return;
        }
        if (valorRecebido <= 0) {
            Alert.alert(
                'Informe o valor',
                'Digite um valor recebido maior que zero.'
            );
            return;
        }
        if (valorExcedido) {
            Alert.alert(
                'Valor acima do saldo',
                'O valor recebido não pode ser maior que o que falta receber.'
            );
            return;
        }

        const dataOcorrencia = calcularData();
        if (!dataOcorrencia) {
            Alert.alert(
                'Confira a data',
                'Use o formato DD/MM/AAAA para informar outra data.'
            );
            return;
        }

        if (!onConfirmarRecebimento) {
            Alert.alert(
                'Recebimento preenchido',
                'Conecte onConfirmarRecebimento ao endpoint de recebimentos para salvar este registro.'
            );
            return;
        }

        envioEmAndamento.current = true;
        Keyboard.dismiss();
        setEnviando(true);
        try {
            await onConfirmarRecebimento({
                vendaId: venda.id,
                valor: Number(valorRecebido.toFixed(2)),
                formaInformada:
                    formas.find((forma) => forma.valor === formaSelecionada)?.valor ??
                    null,
                formaExibida:
                    formaSelecionada == null
                        ? 'Não sei'
                        : formas.find(
                              (forma) =>
                                  forma.rotulo === formaSelecionada ||
                                  forma.valor === formaSelecionada
                          )?.rotulo ?? 'Não sei',
                dataOcorrencia,
            });
            if (onRecebimentoRegistrado) {
                liberarSaida();
                onRecebimentoRegistrado();
            }
        } catch (erro) {
            Alert.alert(
                'Não foi possível confirmar',
                erro.message || 'Tente novamente.'
            );
        } finally {
            envioEmAndamento.current = false;
            setEnviando(false);
        }
    }

    return (
        <SafeAreaView edges={['bottom']} style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.conteudo}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}>
                <CabecalhoVenda
                    titulo="Informar recebimento"
                    onVoltar={onVoltar}
                    alinhamento="esquerda"
                />

                <View style={styles.cartaoCliente}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarTexto}>{iniciais(nomeCliente)}</Text>
                    </View>
                    <View style={styles.dadosCliente}>
                        <Text style={styles.nomeCliente} numberOfLines={1}>
                            {nomeCliente ?? 'Cliente não informado'}
                        </Text>
                        <Text style={styles.subtituloCliente} numberOfLines={1}>
                            Venda #{numeroVenda} ·{' '}
                            {venda.itens?.[0]?.nome ?? venda.descricao ?? 'Venda'}
                        </Text>
                    </View>
                    <Text style={styles.seloReceber}>A receber</Text>
                </View>

                <Text style={styles.rotuloCampo}>Valor recebido</Text>
                <View style={[styles.campoValor, valorExcedido && styles.campoErro]}>
                    <Text style={styles.prefixoMoeda}>R$</Text>
                    <TextInput
                        accessibilityLabel="Valor recebido"
                        style={styles.inputValor}
                        keyboardType="decimal-pad"
                        value={valorDigitado}
                        placeholder={saldoConhecido ? undefined : 'Saldo indisponível'}
                        placeholderTextColor="#7A7C7E"
                        onChangeText={(texto) =>
                            setValorDigitado(formatarCampo(lerValor(texto)))
                        }
                        selectTextOnFocus
                    />
                </View>

                <View style={styles.atalhosValor}>
                    <TouchableOpacity
                        style={styles.atalho}
                        onPress={() => definirValor(faltaAgora)}>
                        <Text style={styles.textoAtalho}>Tudo · {preco(faltaAgora)}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.atalho}
                        onPress={() => definirValor(faltaAgora / 2)}>
                        <Text style={styles.textoAtalho}>
                            Metade · {preco(faltaAgora / 2)}
                        </Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.rotuloPergunta}>
                    Como recebeu? <Text style={styles.opcional}>(opcional)</Text>
                </Text>
                <View style={styles.opcoesForma}>
                    {formas.map((forma) => {
                        const ativa =
                            formaSelecionada != null &&
                            (formaSelecionada === forma.valor ||
                                formaSelecionada === forma.rotulo);
                        return (
                            <TouchableOpacity
                                key={forma.rotulo}
                                accessibilityRole="button"
                                accessibilityState={{ selected: ativa }}
                                style={[styles.chip, ativa && styles.chipAtivo]}
                                onPress={() =>
                                    setFormaSelecionada(forma.valor ?? forma.rotulo)
                                }>
                                <Text
                                    style={[styles.textoChip, ativa && styles.textoChipAtivo]}>
                                    {forma.rotulo}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <Text style={styles.rotuloPergunta}>Quando?</Text>
                <View style={styles.opcoesData}>
                    {datas.map((data) => {
                        const ativa = dataSelecionada === data;
                        return (
                            <TouchableOpacity
                                key={data}
                                accessibilityRole="button"
                                accessibilityState={{ selected: ativa }}
                                style={[
                                    styles.chip,
                                    styles.chipData,
                                    ativa && styles.chipAtivo,
                                ]}
                                onPress={() => setDataSelecionada(data)}>
                                <Text
                                    style={[styles.textoChip, ativa && styles.textoChipAtivo]}>
                                    {data}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
                {dataSelecionada === 'Outra data' ? (
                    <TextInput
                        accessibilityLabel="Data do recebimento"
                        style={styles.campoData}
                        placeholder="DD/MM/AAAA"
                        placeholderTextColor="#7A7C7E"
                        keyboardType="numbers-and-punctuation"
                        value={dataPersonalizada}
                        onChangeText={setDataPersonalizada}
                    />
                ) : null}

                <View style={styles.resumoSaldo}>
                    <View>
                        <Text style={styles.rotuloSaldo}>Falta agora</Text>
                        <Text style={styles.valorSaldo}>{saldoConhecido ? preco(faltaAgora) : '—'}</Text>
                    </View>
                    <Text style={styles.seta}>›</Text>
                    <View style={styles.ladoDireito}>
                        <Text style={styles.rotuloSaldo}>Vai faltar</Text>
                        <Text
                            style={[
                                styles.valorSaldoFinal,
                                vaiFaltar > 0 && styles.valorPendente,
                            ]}>
                            {saldoConhecido ? preco(vaiFaltar) : '—'}
                        </Text>
                    </View>
                </View>

                <View style={styles.aviso}>
                    <Text style={styles.iconeAviso}>ⓘ</Text>
                    <Text style={styles.textoAviso}>
                        {saldoConhecido
                            ? 'Você está declarando um pagamento feito fora do app. Ele fica marcado como “declarado”.'
                            : 'O saldo desta venda não está disponível. Não é possível confirmar o recebimento até que esse valor seja carregado.'}
                    </Text>
                </View>
            </ScrollView>

            <View style={styles.rodape}>
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{
                        disabled: enviando || valorExcedido,
                        busy: enviando,
                    }}
                    disabled={enviando || valorExcedido || faltaAgora <= 0 || !saldoConhecido || !onConfirmarRecebimento}
                    style={[
                        styles.botaoConfirmar,
                        (enviando || valorExcedido || faltaAgora <= 0 || !saldoConhecido || !onConfirmarRecebimento) &&
                        styles.botaoDesativado,
                    ]}
                    onPress={confirmar}>
                    <Text style={styles.textoBotao}>
                        {enviando ? 'Confirmando…' : 'Confirmar recebimento'}
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F2F3F0' },
    conteudo: { paddingHorizontal: 21, paddingTop: 10, paddingBottom: 16 },
    cartaoCliente: {
        minHeight: 56,
        marginTop: 13,
        paddingHorizontal: 11,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        backgroundColor: '#FFFFFF',
    },
    avatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#D6E6FF',
    },
    avatarTexto: { color: '#1D4E89', fontSize: 9, fontWeight: '700' },
    dadosCliente: { minWidth: 0, flex: 1 },
    nomeCliente: { color: '#111216', fontSize: 11, fontWeight: '700' },
    subtituloCliente: { marginTop: 1, color: '#7A7C7E', fontSize: 9 },
    seloReceber: {
        overflow: 'hidden',
        paddingHorizontal: 9,
        paddingVertical: 5,
        borderRadius: 16,
        color: '#5E3391',
        backgroundColor: '#F3ECFB',
        fontSize: 9,
        fontWeight: '700',
    },
    rotuloCampo: {
        marginTop: 15,
        marginBottom: 5,
        color: '#111216',
        fontSize: 10,
        fontWeight: '700',
    },
    campoValor: {
        minHeight: 43,
        paddingHorizontal: 13,
        borderWidth: 1.5,
        borderColor: '#111216',
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
    },
    campoErro: { borderColor: '#C42B3F' },
    prefixoMoeda: {
        marginRight: 7,
        color: '#A4A6A6',
        fontSize: 14,
        fontWeight: '600',
    },
    inputValor: {
        flex: 1,
        padding: 0,
        color: '#111216',
        fontSize: 15,
        fontWeight: '700',
    },
    atalhosValor: { marginTop: 8, flexDirection: 'row', gap: 7 },
    atalho: {
        minHeight: 32,
        flex: 1,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    textoAtalho: { color: '#303236', fontSize: 9, fontWeight: '600' },
    rotuloPergunta: {
        marginTop: 15,
        marginBottom: 6,
        color: '#111216',
        fontSize: 10,
        fontWeight: '700',
    },
    opcional: { color: '#7A7C7E', fontWeight: '400' },
    opcoesForma: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    opcoesData: { flexDirection: 'row', gap: 6 },
    chip: {
        minHeight: 31,
        paddingHorizontal: 12,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    chipData: { minWidth: 62 },
    chipAtivo: { backgroundColor: '#111216' },
    textoChip: { color: '#34363A', fontSize: 9, fontWeight: '500' },
    textoChipAtivo: { color: '#FFFFFF', fontWeight: '700' },
    campoData: {
        minHeight: 39,
        marginTop: 8,
        paddingHorizontal: 12,
        borderRadius: 14,
        backgroundColor: '#FFFFFF',
        color: '#111216',
        fontSize: 12,
    },
    resumoSaldo: {
        minHeight: 52,
        marginTop: 16,
        paddingHorizontal: 12,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
    },
    rotuloSaldo: { color: '#7A7C7E', fontSize: 9 },
    valorSaldo: {
        color: '#111216',
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '700',
    },
    seta: { flex: 1, color: '#7A7C7E', fontSize: 23, textAlign: 'center' },
    ladoDireito: { alignItems: 'flex-end' },
    valorSaldoFinal: {
        color: '#16733A',
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '700',
    },
    valorPendente: { color: '#7A4200' },
    aviso: {
        minHeight: 50,
        marginTop: 10,
        paddingHorizontal: 11,
        paddingVertical: 9,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        backgroundColor: '#F3ECFB',
    },
    iconeAviso: { color: '#5E3391', fontSize: 15, fontWeight: '700' },
    textoAviso: { flex: 1, color: '#5E3391', fontSize: 9, lineHeight: 13 },
    rodape: {
        paddingHorizontal: 21,
        paddingTop: 8,
        paddingBottom: 11,
        backgroundColor: '#F2F3F0',
    },
    botaoConfirmar: {
        minHeight: 45,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#111216',
    },
    botaoDesativado: { opacity: 0.45 },
    textoBotao: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
});
