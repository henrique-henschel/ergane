import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, numero, raio, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { Esqueleto } from '../../components/Blocos';
import { LeadIcone } from '../../components/Midia';
import { Entrada } from '../../components/Movimento';
import { BotaoIcone, CabecalhoV4, NotaV4 } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
import { Botao } from '../../screens/acesso/componentes';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { consultarAlertas } from '../../services/alertas';
import { notificacoesDoSistema } from '../../notificacoes';

const atualidadeDoAlerta = {
  PENDENTE: 'Os dados da avaliação estavam pendentes de sincronização.',
  DESATUALIZADO: 'A referência mudou desde a avaliação. Consulte a origem para ver o estado atual.',
  REGISTRO_HISTORICO: 'Registro histórico. Os dados podem estar desatualizados. Confira a origem para ver o estado atual.',
};

function formatarData(data) {
  return data.split('-').reverse().join('/');
}

function agruparPorDia(registros, agora = new Date()) {
  const ontem = new Date(agora);
  ontem.setDate(ontem.getDate() - 1);
  const dia = (data) => data.toLocaleDateString('pt-BR');
  const grupos = new Map();
  for (const alerta of registros) {
    const data = dia(new Date(alerta.ocorridoEm));
    if (!grupos.has(data)) {
      grupos.set(data, { key: data, titulo: data === dia(agora) ? 'Hoje' : data === dia(ontem) ? 'Ontem' : data, data: [] });
    }
    grupos.get(data).data.push(alerta);
  }
  return [...grupos.values()];
}

function abrirOrigem(alerta) {
  if (alerta.tipo === 'SALDO_MINIMO') {
    router.push({ pathname: '/produtos/[id]', params: { id: alerta.referenciaId } });
  } else {
    router.push({ pathname: '/historico', params: { de: alerta.inicio, ate: alerta.fim } });
  }
}

function Acao({ children, onPress }) {
  const tema = useTema();
  return (
    <Tocavel accessibilityRole="button" style={styles.acao} escala={false} onPress={onPress}>
      <Text style={[tipo.apoioForte, { color: tema.link }]}>{children}</Text>
    </Tocavel>
  );
}

function Aviso({ alerta, indice }) {
  const tema = useTema();
  const estoque = alerta.tipo === 'SALDO_MINIMO';
  const formato = estoque ? new Intl.NumberFormat('pt-BR')
    : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const periodo = alerta.inicio === alerta.fim ? formatarData(alerta.inicio)
    : `${formatarData(alerta.inicio)} a ${formatarData(alerta.fim)}`;
  const horario = new Date(alerta.ocorridoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  async function mostrarNaBarra() {
    const resultado = await notificacoesDoSistema.publicarAviso(alerta.id);
    if (resultado === 'publicada') Alert.alert('Aviso enviado', 'Confira a barra de notificações do Android.');
    else if (resultado === 'bloqueada') Alert.alert('Notificações desativadas', 'Confira as permissões e o canal Avisos da Ergane nos ajustes do Android.');
    else Alert.alert('Não foi possível enviar o aviso', 'Tente novamente. A justificativa continua disponível aqui.');
  }

  return (
    <Entrada indice={indice} style={[styles.cartao, { backgroundColor: tema.superficie }]}>
      <LeadIcone icone={estoque ? 'box' : 'target'} cor={estoque ? tema.atencao : tema.sucesso} tema={tema} />
      <View style={styles.textoCartao}>
        <View style={styles.tituloCartao}>
          <Text accessibilityRole="header" style={[tipo.corpoForte, styles.textoTitulo, { color: tema.tinta }]}>
            {alerta.titulo}
          </Text>
          <Text style={[tipo.apoio, numero, { color: tema.tintaFraca }]}>{horario}</Text>
        </View>
        <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>
          <Text style={tipo.apoioForte}>Por quê: </Text>{alerta.motivo}
        </Text>
        <Text style={[tipo.apoio, numero, { color: tema.tintaFraca }]}>
          {`${estoque ? 'Saldo' : 'Total'}: ${formato.format(alerta.valorConsiderado)} · ${estoque ? 'Limite' : 'Meta'}: ${formato.format(alerta.limite)}\nPeríodo: ${periodo}`}
        </Text>
        <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>
          {atualidadeDoAlerta[alerta.atualidade] ?? atualidadeDoAlerta.REGISTRO_HISTORICO}
        </Text>
        <View style={styles.acoes}>
          <Acao onPress={() => abrirOrigem(alerta)}>{estoque ? 'Ajustar estoque' : 'Ver vendas do período'}</Acao>
          {Platform.OS === 'android' && <Acao onPress={mostrarNaBarra}>Mostrar na barra</Acao>}
        </View>
      </View>
    </Entrada>
  );
}

export default function Alertas() {
  const { requisitar } = useNegocio();
  const tema = useTema();
  const { bottom } = useSafeAreaInsets();
  const [pagina, setPagina] = useState(0);
  const [tentativa, setTentativa] = useState(0);
  const chave = `${pagina}:${tentativa}`;
  const [consulta, setConsulta] = useState(null);

  useFocusEffect(useCallback(() => {
    let ativa = true;
    consultarAlertas(requisitar, pagina)
      .then((dados) => { if (ativa) setConsulta({ chave, dados }); })
      .catch(() => { if (ativa) setConsulta({ chave, erro: true }); });
    return () => { ativa = false; };
  }, [chave, pagina, requisitar]));

  const atual = consulta?.chave === chave ? consulta : null;

  function ajustarNotificacoes() {
    Alert.alert('Notificações do Android', 'Escolha se a Ergane pode mostrar avisos na barra do aparelho.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Abrir ajustes', onPress: () => Linking.openSettings().catch(() => {}) },
      {
        text: 'Permitir',
        onPress: async () => {
          const resultado = await notificacoesDoSistema.habilitarNotificacoes();
          if (resultado === 'habilitada') Alert.alert('Notificações permitidas');
          else Alert.alert('Notificações indisponíveis', 'Confira a permissão e os canais da Ergane nos ajustes do Android.');
        },
      },
    ]);
  }

  return (
    <SectionList
      sections={agruparPorDia(atual?.dados?.registros ?? [])}
      keyExtractor={(alerta) => alerta.id}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={[styles.conteudo, { paddingBottom: Math.max(espaco.x6, bottom) }]}
      ListHeaderComponent={(
        <CabecalhoV4 titulo="Avisos" tema={tema}
          onVoltar={() => router.canGoBack() ? router.back() : router.replace('/inicio')}
          direita={Platform.OS === 'android' ? (
            <BotaoIcone nome="sliders" rotulo="Ajustes de notificações do Android" tema={tema} onPress={ajustarNotificacoes} />
          ) : undefined} />
      )}
      renderSectionHeader={({ section }) => (
        <Text accessibilityRole="header" style={[tipo.secao, styles.dia, { color: tema.tinta }]}>{section.titulo}</Text>
      )}
      renderItem={({ item, index }) => <Aviso alerta={item} indice={index} />}
      ListEmptyComponent={!atual
        ? <View style={styles.estado}><Esqueleto altura={medida.linha * 2} /><Esqueleto altura={medida.linha * 2} /></View>
        : atual.erro ? (
          <View style={styles.estado}>
            <NotaV4 tema={tema} cor={tema.erro} icone="alert">
              Não foi possível consultar os avisos. Confira a conexão e tente novamente.
            </NotaV4>
            <Botao variante="secundario" tamanho="medio" icone="sync" onPress={() => setTentativa((valor) => valor + 1)}>Tentar de novo</Botao>
          </View>
        ) : <View style={styles.estado}><NotaV4 tema={tema} icone="bell">Nenhum aviso disponível nesta página.</NotaV4></View>}
      ListFooterComponent={(
        <View style={styles.rodape}>
          {atual?.dados && pagina > 0 && <Acao onPress={() => setPagina(pagina - 1)}>Página anterior</Acao>}
          {atual?.dados?.temMais && <Acao onPress={() => setPagina(pagina + 1)}>Próxima página</Acao>}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  conteudo: { paddingHorizontal: grade.margem },
  dia: { marginTop: espaco.x6, marginBottom: espaco.x3 },
  estado: { marginTop: espaco.x6, gap: espaco.x3 },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', columnGap: espaco.x4 },
  acao: { minHeight: medida.alvoMinimo, alignSelf: 'flex-start', justifyContent: 'center' },
  cartao: { borderRadius: raio.r28, padding: espaco.x4, marginBottom: espaco.x3, flexDirection: 'row', gap: espaco.x3 },
  textoCartao: { flex: 1, minWidth: 0, gap: espaco.x1 },
  tituloCartao: { flexDirection: 'row', gap: espaco.x2, alignItems: 'flex-start', flexWrap: 'wrap' },
  textoTitulo: { flex: 1, minWidth: 0 },
  rodape: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.x4 },
});
