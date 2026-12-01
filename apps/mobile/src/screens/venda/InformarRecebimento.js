import { useMemo, useRef, useState } from 'react';
import { Alert, Keyboard, StyleSheet, Text, View } from 'react-native';

import { espaco, grade, numero, raio, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { FileiraChips, Selo } from '../../components/Controles';
import { Avatar } from '../../components/Midia';
import { Entrada } from '../../components/Movimento';
import { NotaV4, TelaV4 } from '../../components/TelaV4';
import { useProtegerFormulario } from '../../hooks/useProtegerFormulario';
import { criarUseEstilos } from '../../hooks/useTema';
import { formatarEntradaData } from '../../utils/data';
import { formatarCentavos, formatarEntradaDinheiro } from '../../utils/dinheiro';
import { Botao, Campo, Icone } from '../acesso/componentes';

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
    const descricaoItens = (venda.itens ?? []).map((item) => item.nome).filter(Boolean).join(', ');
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

    const opcoesForma = formas.map((forma) => ({ id: forma.valor ?? forma.rotulo, rotulo: forma.rotulo }));

    return (
        <TelaV4
            titulo="Informar recebimento"
            alinhamento="esquerda"
            onVoltar={onVoltar}
            cabecalhoDesabilitado={enviando}
            gap={grade.campoTopo}
            rodape={(
                <Botao carregando={enviando} haptico="sucesso" desabilitado={!saldoConhecido} onPress={confirmar}>
                    Confirmar recebimento
                </Botao>
            )}>
            <Entrada style={[styles.cliente, { backgroundColor: tema.superficie }]}>
                <Avatar nome={nomeCliente ?? '—'} />
                <View style={styles.flexivel}>
                    <Text numberOfLines={1} style={[tipo.corpoForte, { color: tema.tinta }]}>
                        {nomeCliente ?? 'Cliente não informado'}
                    </Text>
                    <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaFraca }]}>
                        Venda #{numeroVenda}{descricaoItens ? ` · ${descricaoItens}` : ''}
                    </Text>
                </View>
                <Selo texto="A receber" />
            </Entrada>

            <View style={styles.grupo}>
                <Campo
                    rotulo="Valor recebido"
                    prefixo="R$"
                    keyboardType="number-pad"
                    value={valorDigitado}
                    editable={saldoConhecido && !enviando}
                    placeholder={saldoConhecido ? '0,00' : 'Saldo indisponível'}
                    onChangeText={(texto) => setValorDigitado(formatarEntradaDinheiro(texto))}
                    erro={valorExcedido ? 'O valor recebido não pode ser maior que o que falta receber.' : undefined}
                />
                <View style={styles.atalhos}>
                    <View style={styles.flexivel}>
                        <Botao variante="secundario" tamanho="medio" haptico desabilitado={!saldoConhecido}
                            onPress={() => definirValor(faltaAgora)}>{`Tudo · ${preco(faltaAgora)}`}</Botao>
                    </View>
                    <View style={styles.flexivel}>
                        <Botao variante="secundario" tamanho="medio" haptico desabilitado={!saldoConhecido}
                            onPress={() => definirValor(faltaAgora / 2)}>{`Metade · ${preco(faltaAgora / 2)}`}</Botao>
                    </View>
                </View>
            </View>

            <View style={styles.grupo}>
                <Text style={[tipo.apoioForte, { color: tema.tinta }]}>
                    Como recebeu? <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>(opcional)</Text>
                </Text>
                <FileiraChips rotulo="Como recebeu" valor={formaSelecionada ?? 'Não sei'} opcoes={opcoesForma}
                    onChange={setFormaSelecionada} />
            </View>

            <View style={styles.grupo}>
                <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Quando?</Text>
                <FileiraChips rotulo="Quando recebeu" valor={dataSelecionada} quebrar
                    opcoes={datas.map((data) => ({ id: data, rotulo: data }))} onChange={setDataSelecionada} />
                {dataSelecionada === 'Outra data' ? (
                    <Campo rotulo="Data do recebimento" placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10}
                        value={dataPersonalizada} onChangeText={(texto) => setDataPersonalizada(formatarEntradaData(texto))} />
                ) : null}
            </View>

            <View style={[styles.saldo, { backgroundColor: tema.superficie }]} accessible
                accessibilityLabel={`Falta agora ${saldoConhecido ? preco(faltaAgora) : 'indisponível'}. Vai faltar ${saldoConhecido ? preco(vaiFaltar) : 'indisponível'}`}>
                <View style={styles.flexivel}>
                    <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>Falta agora</Text>
                    <Text maxFontSizeMultiplier={1.3} style={[tipo.secao, numero, { color: tema.tinta }]}>
                        {saldoConhecido ? preco(faltaAgora) : '—'}
                    </Text>
                </View>
                <Icone nome="chev" cor={tema.tintaFraca} />
                <View style={[styles.flexivel, styles.direita]}>
                    <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>Vai faltar</Text>
                    <Text maxFontSizeMultiplier={1.3}
                        style={[tipo.secao, numero, { color: vaiFaltar === 0 && saldoConhecido ? tema.sucesso[1] : tema.tinta }]}>
                        {saldoConhecido ? preco(vaiFaltar) : '—'}
                    </Text>
                </View>
            </View>

            <NotaV4 tema={tema} cor={saldoConhecido ? tema.info : tema.atencao} icone={saldoConhecido ? 'info' : 'alert'}>
                {saldoConhecido
                    ? 'Você está declarando um pagamento feito fora do app. Ele fica marcado como “declarado”.'
                    : 'O saldo desta venda não está disponível. Não é possível confirmar o recebimento até que esse valor seja carregado.'}
            </NotaV4>
        </TelaV4>
    );
}

// Receber.png / EscuroReceber.png
const useEstilos = criarUseEstilos(() => StyleSheet.create({
    flexivel: { flex: 1, minWidth: 0 },
    direita: { alignItems: 'flex-end' },
    cliente: { borderRadius: raio.r28, padding: espaco.x4, flexDirection: 'row', alignItems: 'center', gap: espaco.x3 },
    grupo: { gap: espaco.x2 },
    atalhos: { flexDirection: 'row', gap: espaco.x3, marginTop: espaco.x2 },
    saldo: { borderRadius: raio.r28, padding: espaco.x4, flexDirection: 'row', alignItems: 'center', gap: espaco.x3 },
}));
