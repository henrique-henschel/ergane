import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, medida, raio, tipo } from '../../../../theme';
import { useTema } from '../../../ajustes/ProvedorAparencia';
import { useConsultaDeTela } from '../../../hooks/useConsultaDeTela';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import { Botao, Icone, Nota } from '../../../screens/acesso/componentes';
import { CabecalhoPedido, dataPedido, dinheiroPedido, SeloPedido, styles as comum } from '../../../screens/encomendas/componentes';
import { buscarEncomenda, etapasEncomenda } from '../../../services/encomendas';
import { formatarCentavos, paraCentavos } from '../../../utils/dinheiro';

const quantidade = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

function Andamento({ encomenda, tema }) {
  const atual = etapasEncomenda.findIndex(([id]) => id === encomenda.situacao);
  return (
    <View style={[comum.cartao, { backgroundColor: tema.superficie }]}>
      {atual >= 0 && (
        <View style={styles.andamento}>
          {etapasEncomenda.map(([id, texto], indice) => (
            <View key={id} style={comum.flexivel} accessible
              accessibilityLabel={`${texto}${atual === indice ? ' · etapa atual' : ''}`}>
              <View style={[styles.trilha, { backgroundColor: indice <= atual ? tema.selecao : tema.linha }]} />
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[
                atual === indice ? tipo.apoioForte : tipo.apoio,
                { color: indice <= atual ? tema.tinta : tema.tintaFraca },
              ]}>{texto}</Text>
            </View>
          ))}
        </View>
      )}
      <SeloPedido situacao={encomenda.situacao} tema={tema} />
    </View>
  );
}

function ItensPedido({ itens, descricao, tema }) {
  if (!descricao && !itens?.length) return null;
  return (
    <View style={styles.secao}>
      <Text accessibilityRole="header" style={[tipo.secao, { color: tema.tinta }]}>Itens</Text>
      <View style={[styles.grupo, { backgroundColor: tema.superficie }]}>
        {descricao ? <Text style={[tipo.corpo, styles.descricao, { color: tema.tinta }]}>{descricao}</Text> : null}
        {(itens ?? []).map((item, indice) => {
          const preco = paraCentavos(item.precoUnitario);
          const qtd = item.quantidade == null ? null : Number(item.quantidade);
          const total = preco !== null && Number.isFinite(qtd) ? formatarCentavos(Math.round(preco * qtd)) : '—';
          return (
            <View key={item.id} style={[comum.linha, styles.item, indice > 0 && styles.divisor, { borderColor: tema.linha }]}>
              <View style={[styles.leadItem, { backgroundColor: tema.info[0] }]}>
                <Icone nome="box" cor={tema.info[1]} />
              </View>
              <View style={comum.flexivel}>
                <Text numberOfLines={2} style={[tipo.corpo, { color: tema.tinta }]}>{item.descricaoSnapshot}</Text>
                <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaSuave }]}>
                  {Number.isFinite(qtd) ? `${quantidade.format(qtd)} × ${dinheiroPedido(item.precoUnitario)}` : 'Quantidade não informada'}
                </Text>
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[tipo.corpoForte, comum.valor, { color: tema.tinta }]}>{total}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function RotaDetalheEncomenda() {
  const tema = useTema();
  const { bottom } = useSafeAreaInsets();
  const { id } = useLocalSearchParams();
  const { requisitar } = useNegocio();
  const consulta = useConsultaDeTela(useCallback(() => {
    if (typeof id !== 'string') throw new Error('Encomenda não encontrada.');
    return buscarEncomenda(requisitar, id);
  }, [id, requisitar]));
  const { dados: encomenda, erro } = consulta;

  const iniciais = encomenda?.referenciaPedido?.trim().split(/\s+/).slice(0, 2)
    .map((palavra) => Array.from(palavra)[0]).join('').toLocaleUpperCase('pt-BR');

  return (
    <ScrollView style={{ backgroundColor: tema.fundo }}
      contentContainerStyle={[comum.conteudo, styles.conteudo, { paddingBottom: Math.max(espaco.x6, bottom) }]}>
      <CabecalhoPedido titulo={encomenda ? `Encomenda #${encomenda.id.slice(0, 8).toUpperCase()}` : 'Encomenda'} retorno="/encomendas" tema={tema} />
      {erro ? (
        <View style={styles.secao}>
          <Nota tipoNota="erro">{erro.message}</Nota>
          <Botao variante="secundario" onPress={consulta.recarregar}>Tentar novamente</Botao>
        </View>
      ) : !encomenda ? (
        <ActivityIndicator color={tema.tinta} accessibilityLabel="Carregando encomenda" />
      ) : (
        <>
          <View style={[comum.linha, styles.perfil, { backgroundColor: tema.superficie }]}>
            <View style={[styles.avatar, { backgroundColor: tema.azul[0] }]}>
              <Text numberOfLines={1} style={[tipo.corpoForte, { color: tema.azul[1] }]}>{iniciais}</Text>
            </View>
            <View style={comum.flexivel}>
              <Text numberOfLines={2} style={[tipo.corpoForte, { color: tema.tinta }]}>{encomenda.referenciaPedido}</Text>
              <Text numberOfLines={2} style={[tipo.apoio, { color: tema.tintaSuave }]}>{dataPedido(encomenda.entregaPrevista)}</Text>
              {encomenda.contatoOpcional ? (
                <Text selectable style={[tipo.apoio, { color: tema.tintaSuave }]}>{encomenda.contatoOpcional}</Text>
              ) : null}
            </View>
          </View>
          <Andamento encomenda={encomenda} tema={tema} />
          <ItensPedido itens={encomenda.itens} descricao={encomenda.descricao} tema={tema} />
          <View style={styles.secao}>
            <Text accessibilityRole="header" style={[tipo.secao, { color: tema.tinta }]}>Dinheiro</Text>
            <View style={[comum.linha, styles.perfil, { backgroundColor: tema.superficie }]}>
              <Text style={[tipo.corpo, comum.flexivel, { color: tema.tinta }]}>Total combinado</Text>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[tipo.corpoForte, comum.valor, { color: tema.tinta }]}>
                {dinheiroPedido(encomenda.totalCombinado)}
              </Text>
            </View>
          </View>
          {encomenda.vendaGeradaId && (
            <Pressable accessibilityRole="button" onPress={() => router.push({
              pathname: '/historico/[id]', params: { id: encomenda.vendaGeradaId },
            })} style={[comum.linha, styles.perfil, { backgroundColor: tema.superficie }]}>
              <Text style={[tipo.corpoForte, comum.flexivel, { color: tema.link }]}>Ver venda vinculada</Text>
              <Icone nome="chev" cor={tema.tintaFraca} />
            </Pressable>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  conteudo: { gap: espaco.x6 },
  perfil: { padding: espaco.x4, gap: espaco.x3, minHeight: medida.linha, borderRadius: raio.r28 },
  avatar: { width: medida.botaoIcone, height: medida.botaoIcone, borderRadius: raio.r24, alignItems: 'center', justifyContent: 'center' },
  andamento: { flexDirection: 'row', gap: espaco.x1 },
  trilha: { height: espaco.x1, borderRadius: raio.pilula, marginBottom: espaco.x2 },
  secao: { gap: espaco.x3 },
  grupo: { borderRadius: raio.r28, overflow: 'hidden' },
  descricao: { padding: espaco.x4 },
  item: { minHeight: medida.linha, padding: espaco.x4, gap: espaco.x3 },
  divisor: { borderTopWidth: StyleSheet.hairlineWidth },
  leadItem: { width: medida.lead, height: medida.lead, borderRadius: raio.r12, alignItems: 'center', justifyContent: 'center' },
});
