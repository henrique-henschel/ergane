import { useMemo, useState } from 'react';
import { Alert, Linking, Platform, Share, StyleSheet, Text, View } from 'react-native';

import { espaco, grade, raio, tipo } from '../../../theme';
import { TituloSecao, ValorDinheiro } from '../../components/Blocos';
import { Selo } from '../../components/Controles';
import LocalizacaoDaVenda from '../../components/LocalizacaoDaVenda';
import { Avatar } from '../../components/Midia';
import { Entrada } from '../../components/Movimento';
import { BotaoIcone, CartaoV4, LinhaV4, NotaV4, TelaV4 } from '../../components/TelaV4';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';
import { Botao } from '../acesso/componentes';
import CancelarVenda from './CancelarVenda';

const qtd = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

function preco(valor) {
  const centavos = paraCentavos(valor);
  return centavos === null ? '—' : formatarCentavos(centavos);
}

function idExibicao(venda) {
  return venda.numeroExibicao ?? venda.numero ?? venda.registro ?? String(venda.id ?? '').slice(-4);
}

function dataExibicao(data, hora) {
  if (!data) return hora ?? '';
  const [ano, mes, dia] = String(data).slice(0, 10).split('-').map(Number);
  const dataLocal = new Date(ano, (mes || 1) - 1, dia || 1);
  const diaSemana = dataLocal.toLocaleDateString('pt-BR', { weekday: 'long' });
  const horaCurta = hora ? String(hora).slice(0, 5) : '';
  const rotulo = `${diaSemana[0].toUpperCase()}${diaSemana.slice(1)}, ${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}`;
  return horaCurta ? `${rotulo} · ${horaCurta}` : rotulo;
}

function totalItem(item) {
  const subtotal = paraCentavos(item.subtotal ?? item.total ?? item.valorTotal);
  if (subtotal !== null) return subtotal;
  const unitario = paraCentavos(item.precoUnitario);
  return unitario === null ? null : Math.round(unitario * Number(item.quantidade ?? 0));
}

const FORMAS = {
  DINHEIRO: 'Dinheiro', PIX: 'Pix', CARTAO_DEBITO: 'Cartão de débito', CARTAO_CREDITO: 'Cartão de crédito', OUTRA: 'Outra forma',
};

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

/** Detalhe da venda (VendaDetalhe.png): valor com selo, itens, pagamento e ações. */
export default function DetalheVenda({ venda, onVoltar, onInformarRecebimento, onCompartilhar }) {
  const tema = useTema();
  const styles = useEstilos();
  const [cancelando, setCancelando] = useState(false);
  const [erroRecibo, setErroRecibo] = useState(null);
  const totalCentavos = paraCentavos(venda.totalRegistrado ?? venda.total ?? venda.valor) ?? 0;
  const recebidoApi = venda.totalRecebido ?? venda.valorRecebido;
  const saldoApi = venda.saldoEmAberto ?? venda.valorFaltaReceber;
  const saldoConhecido = saldoApi != null || recebidoApi != null;
  const recebidoCentavos = paraCentavos(recebidoApi) ?? 0;
  const vendaCancelada = venda.situacao === 'CANCELADA';
  const faltaCentavos = paraCentavos(saldoApi) ?? (recebidoApi != null ? Math.max(totalCentavos - recebidoCentavos, 0) : 0);
  const cliente = venda.clienteNome ?? venda.cliente?.nome;
  const itens = venda.itens ?? [];
  const identificador = idExibicao(venda);
  const quando = useMemo(
    () => dataExibicao(venda.dataOcorrencia ?? venda.data, venda.horaOcorrencia ?? venda.hora),
    [venda.dataOcorrencia, venda.data, venda.horaOcorrencia, venda.hora],
  );
  const situacao = vendaCancelada ? 'Cancelada' : !saldoConhecido ? 'Saldo não informado' : faltaCentavos > 0 ? 'A receber' : 'Recebido';
  const podeReceber = !vendaCancelada && !(saldoConhecido && faltaCentavos <= 0);
  const forma = FORMAS[venda.formaPagamentoInformada] ?? 'Não informada';

  async function compartilhar() {
    setErroRecibo(null);
    try {
      if (onCompartilhar) {
        await onCompartilhar(venda);
        return;
      }
      await Share.share({
        title: `Venda #${identificador}`,
        message: [
          `Venda #${identificador} · ${formatarCentavos(totalCentavos)}`,
          ...itens.map((item) => `${qtd.format(item.quantidade ?? 1)} × ${item.nome ?? 'Item'}`),
          quando,
        ].join('\n'),
      });
    } catch {
      setErroRecibo('Não foi possível compartilhar o recibo neste dispositivo.');
    }
  }

  return (
    <>
      <TelaV4
        titulo={`Venda #${identificador}`}
        onVoltar={onVoltar}
        gap={0}
        direita={<BotaoIcone nome="share" rotulo="Enviar recibo" onPress={compartilhar} />}
        rodape={podeReceber ? (
          <Botao icone="receive" onPress={() => onInformarRecebimento?.(venda)}>Informar recebimento</Botao>
        ) : null}
      >
        <Entrada style={[styles.resumo, { backgroundColor: tema.superficie }]}>
          <Selo texto={situacao} cor={vendaCancelada ? tema.erro : situacao === 'Recebido' ? tema.sucesso : undefined} />
          <ValorDinheiro centavos={totalCentavos} cor={vendaCancelada ? tema.tintaFraca : undefined}
            style={[styles.centro, vendaCancelada && styles.riscado]} />
          {cliente ? (
            <View style={styles.cliente}>
              <Avatar nome={cliente} />
              <Text numberOfLines={1} style={[tipo.corpoForte, { color: tema.tinta }]}>{cliente}</Text>
            </View>
          ) : null}
          <Text numberOfLines={2} style={[tipo.apoio, styles.centro, { color: tema.tintaFraca }]}>
            {quando}{venda.registradaPor ? ` · registrada por ${venda.registradaPor}` : ''}
          </Text>
        </Entrada>

        <TituloSecao titulo="Itens" />
        <CartaoV4 tema={tema} indice={1}>
          {itens.length ? itens.map((item, index) => {
            const total = totalItem(item);
            return (
              <LinhaV4 key={item.id ?? `${item.nome}-${index}`} tema={tema} divisoria={index > 0}
                produto={{ nome: item.nome ?? 'Item' }}
                rotulo={[item.nome ?? 'Item da venda', item.diferenciador].filter(Boolean).join(' · ')}
                detalhe={`${qtd.format(item.quantidade ?? 1)} × ${preco(item.precoUnitario)}`}
                valor={total === null ? '—' : formatarCentavos(total)} />
            );
          }) : (
            <LinhaV4 tema={tema} icone="order" rotulo="Itens sem detalhe disponível" valor={formatarCentavos(totalCentavos)} />
          )}
        </CartaoV4>

        <TituloSecao titulo="Pagamento" />
        <CartaoV4 tema={tema} indice={2}>
          <LinhaV4 tema={tema} icone="clock" cor={tema.info} rotulo="Forma informada" valor={forma} />
          <LinhaV4 tema={tema} divisoria icone="receive" cor={tema.sucesso} rotulo="Recebido até agora"
            valor={saldoConhecido ? formatarCentavos(recebidoCentavos) : '—'} />
          <LinhaV4 tema={tema} divisoria icone="alert" cor={tema.atencao} rotulo="Falta receber"
            valor={saldoConhecido ? formatarCentavos(faltaCentavos) : '—'} />
        </CartaoV4>

        <TituloSecao titulo="Ações" />
        <CartaoV4 tema={tema} indice={3}>
          <LinhaV4 tema={tema} icone="share" rotulo="Enviar recibo" onPress={compartilhar} />
          {!vendaCancelada && (
            <LinhaV4 tema={tema} divisoria risco icone="close" rotulo="Cancelar venda" onPress={() => setCancelando(true)} />
          )}
        </CartaoV4>
        {erroRecibo ? <View style={styles.bloco}><NotaV4 tema={tema} cor={tema.erro} icone="alert">{erroRecibo}</NotaV4></View> : null}

        <View style={styles.localizacao}>
          <LocalizacaoDaVenda
            registrada={Boolean(venda.localizacao)}
            mensagem={venda.localizacao ? 'Localização registrada pelo dispositivo.' : 'Localização não registrada.'}
            rotuloAcao="Abrir no mapa"
            onAcao={venda.localizacao && Platform.OS === 'android' ? () => abrirLocalizacaoNoMapa(venda.localizacao) : undefined}
          />
        </View>
      </TelaV4>
      {cancelando && (
        <CancelarVenda numeroVenda={identificador} recebidoCentavos={saldoConhecido ? recebidoCentavos : null}
          onFechar={() => setCancelando(false)} />
      )}
    </>
  );
}

// VendaDetalhe.png / EscuroVendaDetalhe.png
const useEstilos = criarUseEstilos(() => StyleSheet.create({
  resumo: { borderRadius: raio.r28, padding: espaco.x6, alignItems: 'center', gap: espaco.x3 },
  centro: { textAlign: 'center' },
  riscado: { textDecorationLine: 'line-through' },
  cliente: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, maxWidth: '100%' },
  bloco: { marginTop: espaco.x3 },
  localizacao: { marginTop: grade.secaoTopo },
}));
