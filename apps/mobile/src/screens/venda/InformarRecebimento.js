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
import { espaco, grade, medida, numero, raio, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { criarUseEstilos } from '../../hooks/useTema';
import { formatarCentavos } from '../../utils/dinheiro';
import CabecalhoVenda from '../../components/CabecalhoVenda';
import { Icone } from '../acesso/componentes';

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
    return formatarCentavos(Math.round(Number(valor ?? 0) * 100));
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
    const styles = useEstilos();
    const tema = useTema();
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
                    tema={tema}
                    voltarDesabilitado={enviando}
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
                    <Text maxFontSizeMultiplier={1.3} style={styles.seloReceber}>A receber</Text>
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
                        placeholderTextColor={tema.placeholder}
                        onChangeText={(texto) =>
                            setValorDigitado(formatarCampo(lerValor(texto)))
                        }
                        selectTextOnFocus
                    />
                </View>

                <View style={styles.atalhosValor}>
                    <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.atalho}
                        onPress={() => definirValor(faltaAgora)}>
                        <Text style={styles.textoAtalho}>Tudo · {preco(faltaAgora)}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        accessibilityRole="button"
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
                        placeholderTextColor={tema.placeholder}
                        keyboardType="numbers-and-punctuation"
                        value={dataPersonalizada}
                        onChangeText={setDataPersonalizada}
                    />
                ) : null}

                <View style={styles.resumoSaldo}>
                    <View>
                        <Text style={styles.rotuloSaldo}>Falta agora</Text>
                        <Text maxFontSizeMultiplier={1.3} style={styles.valorSaldo}>{saldoConhecido ? preco(faltaAgora) : '—'}</Text>
                    </View>
                    <Icone nome="chev" cor={tema.tintaFraca} />
                    <View style={styles.ladoDireito}>
                        <Text style={styles.rotuloSaldo}>Vai faltar</Text>
                        <Text
                            maxFontSizeMultiplier={1.3}
                            style={[
                                styles.valorSaldoFinal,
                                vaiFaltar > 0 && styles.valorPendente,
                            ]}>
                            {saldoConhecido ? preco(vaiFaltar) : '—'}
                        </Text>
                    </View>
                </View>

                <View style={styles.aviso}>
                    <Icone nome="info" cor={tema.info[1]} />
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

const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
    container: { flex: 1, backgroundColor: tema.fundo },
    conteudo: { paddingHorizontal: grade.margem, paddingTop: espaco.x2, paddingBottom: espaco.x4 },
    cartaoCliente: {
        minHeight: medida.linha,
        marginTop: espaco.x6,
        padding: espaco.x4,
        borderRadius: raio.r28,
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaco.x3,
        backgroundColor: tema.superficie,
    },
    avatar: {
        width: medida.avatar,
        height: medida.avatar,
        borderRadius: raio.pilula,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tema.azul[0],
    },
    avatarTexto: { ...tipo.apoioForte, color: tema.azul[1] },
    dadosCliente: { minWidth: 0, flex: 1 },
    nomeCliente: { ...tipo.corpoForte, color: tema.tinta },
    subtituloCliente: { ...tipo.apoio, color: tema.tintaFraca },
    seloReceber: {
        overflow: 'hidden',
        paddingHorizontal: espaco.x2,
        paddingVertical: espaco.x1,
        borderRadius: raio.pilula,
        color: tema.info[1],
        backgroundColor: tema.info[0],
        ...tipo.selo,
    },
    rotuloCampo: {
        marginTop: espaco.x6,
        marginBottom: espaco.x2,
        color: tema.tinta,
        ...tipo.apoioForte,
    },
    campoValor: {
        minHeight: medida.campo,
        paddingHorizontal: espaco.x4,
        borderWidth: 1.5,
        borderColor: tema.tinta,
        borderRadius: raio.r26,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: tema.superficie,
    },
    campoErro: { borderColor: tema.textoErro },
    prefixoMoeda: {
        marginRight: espaco.x2,
        color: tema.tintaFraca,
        ...tipo.secao,
    },
    inputValor: {
        flex: 1,
        padding: 0,
        color: tema.tinta,
        ...tipo.secao,
        ...numero,
    },
    atalhosValor: { marginTop: espaco.x3, flexDirection: 'row', gap: espaco.x2 },
    atalho: {
        minHeight: medida.chip,
        flex: 1,
        borderRadius: raio.pilula,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tema.superficie,
    },
    textoAtalho: { ...tipo.apoioForte, ...numero, color: tema.tinta, textAlign: 'center' },
    rotuloPergunta: {
        marginTop: espaco.x6,
        marginBottom: espaco.x2,
        color: tema.tinta,
        ...tipo.apoioForte,
    },
    opcional: { ...tipo.apoio, color: tema.tintaFraca },
    opcoesForma: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: espaco.x2,
    },
    opcoesData: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.x2 },
    chip: {
        minHeight: medida.chip,
        paddingHorizontal: espaco.x4,
        borderRadius: raio.pilula,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tema.superficie,
    },
    chipData: { minWidth: medida.botaoMedio },
    chipAtivo: { backgroundColor: tema.selecao },
    textoChip: { ...tipo.apoioForte, color: tema.tintaSuave },
    textoChipAtivo: { color: tema.selecaoTexto },
    campoData: {
        minHeight: medida.campo,
        marginTop: espaco.x2,
        paddingHorizontal: espaco.x4,
        borderRadius: raio.r26,
        backgroundColor: tema.superficie,
        color: tema.tinta,
        ...tipo.corpo,
        ...numero,
    },
    resumoSaldo: {
        minHeight: medida.linha,
        marginTop: espaco.x8,
        padding: espaco.x4,
        borderRadius: raio.r28,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: espaco.x1,
        backgroundColor: tema.superficie,
    },
    rotuloSaldo: { ...tipo.apoio, color: tema.tintaFraca },
    valorSaldo: { ...tipo.secao, ...numero, color: tema.tinta },
    ladoDireito: { alignItems: 'flex-end' },
    valorSaldoFinal: { ...tipo.secao, ...numero, color: tema.sucesso[1] },
    valorPendente: { color: tema.atencao[1] },
    aviso: {
        marginTop: espaco.x4,
        padding: espaco.x4,
        borderRadius: raio.r20,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: espaco.x3,
        backgroundColor: tema.info[0],
    },
    textoAviso: { ...tipo.apoio, flex: 1, color: tema.info[1] },
    rodape: {
        paddingHorizontal: grade.margem,
        paddingTop: espaco.x2,
        paddingBottom: espaco.x4,
        backgroundColor: tema.fundo,
    },
    botaoConfirmar: {
        minHeight: medida.botao,
        borderRadius: raio.pilula,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tema.cta,
    },
    botaoDesativado: { opacity: 0.45 },
    textoBotao: { ...tipo.corpoForte, color: tema.ctaTexto },
}));
