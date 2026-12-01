import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, tipo } from '../../../../theme';
import { useTema } from '../../../ajustes/ProvedorAparencia';
import { useConsultaDeTela } from '../../../hooks/useConsultaDeTela';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import { Chip, CabecalhoPedido, dataLocal, dataPedido, dinheiroPedido, SeloPedido, styles as comum } from '../../../screens/encomendas/componentes';
import { listarEncomendas, pendente } from '../../../services/encomendas';

const filtros = [
  { id: 'pendentes', texto: 'Pendentes', filtrar: pendente },
  { id: 'entregues', texto: 'Entregues', filtrar: ({ situacao }) => situacao === 'ENTREGUE' },
  { id: 'canceladas', texto: 'Canceladas', filtrar: ({ situacao }) => situacao === 'CANCELADA' },
];

function CartaoPedido({ encomenda, tema }) {
  const descricao = encomenda.descricao || encomenda.itens?.map((item) =>
    [item.quantidade, item.descricaoSnapshot].filter(Boolean).join(' ')).join(', ');

  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/encomendas/[id]', params: { id: encomenda.id } })}
      style={[comum.cartao, { backgroundColor: tema.superficie }]}>
      <SeloPedido situacao={encomenda.situacao} tema={tema} />
      <View>
        <Text numberOfLines={1} style={[tipo.corpoForte, { color: tema.tinta }]}>{encomenda.referenciaPedido}</Text>
        {descricao ? <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaSuave }]}>{descricao}</Text> : null}
      </View>
      <View style={[comum.linha, styles.dinheiro, { borderTopColor: tema.linha }]}>
        <Text style={[tipo.apoio, comum.flexivel, { color: tema.tintaSuave }]}>Total combinado</Text>
        <Text style={[tipo.apoioForte, comum.valor, { color: tema.tinta }]}>{dinheiroPedido(encomenda.totalCombinado)}</Text>
      </View>
    </Pressable>
  );
}

export default function RotaEncomendas() {
  const tema = useTema();
  const { bottom } = useSafeAreaInsets();
  const { requisitar } = useNegocio();
  const [filtro, definirFiltro] = useState(filtros[0]);
  const consulta = useConsultaDeTela(useCallback((signal) => listarEncomendas(requisitar, signal), [requisitar]));
  const { dados: encomendas = [], erro } = consulta;

  const hoje = dataLocal();
  const agrupadas = new Map();
  for (const encomenda of encomendas.filter(filtro.filtrar)) {
    const data = encomenda.entregaPrevista;
    if (!agrupadas.has(data)) agrupadas.set(data, []);
    agrupadas.get(data).push(encomenda);
  }
  const secoes = Array.from(agrupadas, ([dataISO, pedidos]) => ({
    key: dataISO,
    titulo: dataPedido(dataISO, hoje),
    data: pedidos,
  }));

  return (
    <View style={[comum.tela, { backgroundColor: tema.fundo }]}>
      <SectionList
        stickySectionHeadersEnabled={false}
        sections={secoes}
        keyExtractor={(pedido) => pedido.id}
        contentContainerStyle={[comum.conteudo, { paddingBottom: Math.max(bottom, espaco.x6) }]}
        refreshControl={<RefreshControl refreshing={consulta.carregando} onRefresh={consulta.recarregar} tintColor={tema.tinta} colors={[tema.tinta]} />}
        ListHeaderComponent={(
          <>
            <CabecalhoPedido titulo="Encomendas" retorno="/gestao" tema={tema} acao={{ icone: 'plus', rotulo: 'Nova encomenda', onPress: () => router.push('/encomendas/nova') }} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtros} contentContainerStyle={styles.chips}>
              {filtros.map((opcao) => (
                <Chip key={opcao.id} selecionado={opcao.id === filtro.id} tema={tema} onPress={() => definirFiltro(opcao)}>
                  {opcao.id === 'pendentes' && encomendas.length ? `${opcao.texto} · ${encomendas.filter(pendente).length}` : opcao.texto}
                </Chip>
              ))}
            </ScrollView>
            {erro ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`${erro.message} Tentar novamente`} onPress={consulta.recarregar}
                style={[comum.cartao, { backgroundColor: tema.erro[0] }]}>
                <Text accessibilityLiveRegion="polite" style={[tipo.apoioForte, { color: tema.erro[1] }]}>{erro.message} Tentar novamente</Text>
              </Pressable>
            ) : null}
          </>
        )}
        ListEmptyComponent={consulta.carregando ? (
          <ActivityIndicator color={tema.tinta} accessibilityLabel="Carregando encomendas" style={styles.estado} />
        ) : !erro ? (
          <Text style={[tipo.corpo, styles.estado, { color: tema.tintaSuave }]}>Nenhuma encomenda neste filtro.</Text>
        ) : null}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={[tipo.secao, styles.data, { color: tema.tinta }]}>{section.titulo}</Text>
        )}
        renderItem={({ item }) => <CartaoPedido encomenda={item} tema={tema} />}
        ItemSeparatorComponent={() => <View style={styles.espaco} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  filtros: { marginHorizontal: -grade.margem, marginTop: espaco.x6 },
  chips: { paddingHorizontal: grade.margem, gap: espaco.x2 },
  data: { marginTop: espaco.x8, marginBottom: espaco.x3 },
  estado: { marginTop: espaco.x8 },
  dinheiro: { paddingTop: espaco.x3, borderTopWidth: StyleSheet.hairlineWidth },
  espaco: { height: espaco.x3 },
});
