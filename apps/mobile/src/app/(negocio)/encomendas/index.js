import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, tipo } from '../../../../theme';
import { useTema } from '../../../ajustes/ProvedorAparencia';
import { Esqueleto } from '../../../components/Blocos';
import { FileiraChips } from '../../../components/Controles';
import { Entrada } from '../../../components/Movimento';
import { NotaV4 } from '../../../components/TelaV4';
import { Tocavel } from '../../../components/Tocavel';
import { useConsultaDeTela } from '../../../hooks/useConsultaDeTela';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import { Botao } from '../../../screens/acesso/componentes';
import { CabecalhoPedido, dataLocal, dataPedido, dinheiroPedido, SeloPedido, styles as comum } from '../../../screens/encomendas/componentes';
import { listarEncomendas, pendente } from '../../../services/encomendas';

const filtros = [
  { id: 'pendentes', texto: 'Pendentes', filtrar: pendente },
  { id: 'entregues', texto: 'Entregues', filtrar: ({ situacao }) => situacao === 'ENTREGUE' },
  { id: 'canceladas', texto: 'Canceladas', filtrar: ({ situacao }) => situacao === 'CANCELADA' },
];

/** Cartão de encomenda (Encomendas.png): selo, cliente, itens e o total combinado. */
function CartaoPedido({ encomenda, tema, indice }) {
  const descricao = encomenda.descricao || encomenda.itens?.map((item) =>
    [item.quantidade, item.descricaoSnapshot].filter(Boolean).join(' ')).join(', ');

  return (
    <Entrada indice={indice}>
      <Tocavel accessibilityRole="button" escala={false}
        accessibilityLabel={`Encomenda de ${encomenda.referenciaPedido}. ${dinheiroPedido(encomenda.totalCombinado)}`}
        onPress={() => router.push({ pathname: '/encomendas/[id]', params: { id: encomenda.id } })}
        style={[comum.cartao, { backgroundColor: tema.superficie }]}>
        <SeloPedido situacao={encomenda.situacao} tema={tema} />
        <View>
          <Text numberOfLines={1} style={[tipo.corpoForte, { color: tema.tinta }]}>{encomenda.referenciaPedido}</Text>
          {descricao ? <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaFraca }]}>{descricao}</Text> : null}
        </View>
        <View style={[comum.linha, styles.dinheiro, { borderTopColor: tema.linha }]}>
          <Text style={[tipo.apoio, comum.flexivel, { color: tema.tintaFraca }]}>Total combinado</Text>
          <Text style={[tipo.apoioForte, comum.valor, { color: tema.tinta }]}>{dinheiroPedido(encomenda.totalCombinado)}</Text>
        </View>
      </Tocavel>
    </Entrada>
  );
}

export default function RotaEncomendas() {
  const tema = useTema();
  const { bottom } = useSafeAreaInsets();
  const { requisitar } = useNegocio();
  const [filtroId, definirFiltroId] = useState(filtros[0].id);
  const filtro = filtros.find(({ id }) => id === filtroId);
  const consulta = useConsultaDeTela(useCallback((signal) => listarEncomendas(requisitar, signal), [requisitar]));
  const { dados: encomendas = [], erro } = consulta;

  const hoje = dataLocal();
  const agrupadas = new Map();
  for (const encomenda of encomendas.filter(filtro.filtrar)) {
    const data = encomenda.entregaPrevista;
    if (!agrupadas.has(data)) agrupadas.set(data, []);
    agrupadas.get(data).push(encomenda);
  }
  const secoes = Array.from(agrupadas, ([dataISO, pedidos]) => ({ key: dataISO, titulo: dataPedido(dataISO, hoje), data: pedidos }));
  const totalPendentes = encomendas.filter(pendente).length;

  return (
    <View style={[comum.tela, { backgroundColor: tema.fundo }]}>
      <SectionList
        stickySectionHeadersEnabled={false}
        sections={secoes}
        keyExtractor={(pedido) => pedido.id}
        contentContainerStyle={[comum.conteudo, { paddingBottom: Math.max(bottom, espaco.x6) }]}
        refreshControl={<RefreshControl refreshing={consulta.carregando && encomendas.length > 0} onRefresh={consulta.recarregar} tintColor={tema.tinta} colors={[tema.tinta]} />}
        ListHeaderComponent={(
          <>
            <CabecalhoPedido titulo="Encomendas" retorno="/gestao" tema={tema}
              acao={{ icone: 'plus', rotulo: 'Nova encomenda', onPress: () => router.push('/encomendas/nova') }} />
            <View style={styles.filtros}>
              <FileiraChips rotulo="Situação" valor={filtroId} onChange={definirFiltroId}
                opcoes={filtros.map(({ id, texto }) => ({
                  id, rotulo: id === 'pendentes' && encomendas.length ? `${texto} · ${totalPendentes}` : texto,
                }))} />
            </View>
            {erro ? (
              <View style={styles.erro}>
                <NotaV4 tema={tema} cor={tema.erro} icone="alert">{erro.message}</NotaV4>
                <Botao variante="secundario" tamanho="medio" icone="sync" onPress={consulta.recarregar}>Tentar de novo</Botao>
              </View>
            ) : null}
          </>
        )}
        ListEmptyComponent={consulta.carregando ? (
          <View style={styles.estado}><Esqueleto altura={medida.linha * 2 + espaco.x8} /></View>
        ) : !erro ? (
          <View style={styles.estado}><NotaV4 tema={tema} icone="order">Nenhuma encomenda neste filtro.</NotaV4></View>
        ) : null}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={[tipo.secao, styles.data, { color: tema.tinta }]}>{section.titulo}</Text>
        )}
        renderItem={({ item, index }) => <CartaoPedido encomenda={item} tema={tema} indice={index} />}
        ItemSeparatorComponent={() => <View style={styles.espaco} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  filtros: { marginTop: espaco.x6 },
  erro: { marginTop: espaco.x4, gap: espaco.x3 },
  data: { marginTop: grade.secaoTopo, marginBottom: grade.secaoConteudo },
  estado: { marginTop: espaco.x8 },
  dinheiro: { paddingTop: espaco.x3, borderTopWidth: StyleSheet.hairlineWidth },
  espaco: { height: espaco.x3 },
});
