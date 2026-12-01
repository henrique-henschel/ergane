import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { espaco, medida, raio, tipo } from '../../../../theme';
import { useTema } from '../../../ajustes/ProvedorAparencia';
import { Esqueleto, TituloSecao } from '../../../components/Blocos';
import { Avatar } from '../../../components/Midia';
import { Entrada } from '../../../components/Movimento';
import { BotaoIcone, CartaoV4, LinhaV4, NotaV4, TelaV4 } from '../../../components/TelaV4';
import { useConsultaDeTela } from '../../../hooks/useConsultaDeTela';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import { Botao } from '../../../screens/acesso/componentes';
import { dataPedido, dinheiroPedido, SeloPedido } from '../../../screens/encomendas/componentes';
import { buscarEncomenda, etapasEncomenda, pendente } from '../../../services/encomendas';
import { formatarCentavos, paraCentavos } from '../../../utils/dinheiro';

const quantidade = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
// Rótulo da ação principal por etapa (EncomendaDetalhe.png).
const PROXIMA_ACAO = { ABERTA: 'Começar preparo', EM_PREPARACAO: 'Marcar como pronta', PRONTA: 'Marcar como entregue' };

/** Barra de etapas (D04): trilhos preenchidos até a etapa atual, rótulo da atual em negrito. */
function Andamento({ encomenda, tema }) {
  const atual = etapasEncomenda.findIndex(([id]) => id === encomenda.situacao);
  return (
    <View style={[styles.cartao, { backgroundColor: tema.superficie }]}>
      {atual >= 0 ? (
        <View style={styles.andamento}>
          {etapasEncomenda.map(([id, texto], indice) => (
            <View key={id} style={styles.flexivel} accessible accessibilityLabel={`${texto}${atual === indice ? ' · etapa atual' : ''}`}>
              <View style={[styles.trilha, { backgroundColor: indice <= atual ? tema.selecao : tema.linha }]} />
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[
                atual === indice ? tipo.apoioForte : tipo.apoio,
                { color: indice <= atual ? tema.tinta : tema.tintaFraca },
              ]}>{texto}</Text>
            </View>
          ))}
        </View>
      ) : <SeloPedido situacao={encomenda.situacao} tema={tema} />}
    </View>
  );
}

export default function RotaDetalheEncomenda() {
  const tema = useTema();
  const { id } = useLocalSearchParams();
  const { requisitar } = useNegocio();
  const consulta = useConsultaDeTela(useCallback(() => {
    if (typeof id !== 'string') throw new Error('Encomenda não encontrada.');
    return buscarEncomenda(requisitar, id);
  }, [id, requisitar]));
  const { dados: encomenda, erro } = consulta;
  const voltar = () => (router.canGoBack() ? router.back() : router.replace('/encomendas'));
  const telefone = String(encomenda?.contatoOpcional ?? '').replace(/\D/g, '');
  const aberta = encomenda && pendente(encomenda);
  const acao = encomenda ? PROXIMA_ACAO[encomenda.situacao] : null;

  return (
    <TelaV4
      titulo={encomenda ? `Encomenda #${encomenda.id.slice(0, 4).toUpperCase()}` : 'Encomenda'}
      onVoltar={voltar}
      gap={0}
      rodape={aberta && acao ? (
        <>
          <Botao desabilitado rotulo={`${acao}, indisponível no app`}>{acao}</Botao>
          <Botao variante="texto" desabilitado rotulo="Cancelar encomenda, indisponível no app">Cancelar encomenda</Botao>
        </>
      ) : null}
    >
      {erro ? (
        <View style={styles.bloco}>
          <NotaV4 tema={tema} cor={tema.erro} icone="alert">{erro.message}</NotaV4>
          <Botao variante="secundario" tamanho="medio" icone="sync" onPress={consulta.recarregar}>Tentar de novo</Botao>
        </View>
      ) : !encomenda ? (
        <View style={styles.bloco}>
          <Esqueleto altura={medida.linha + espaco.x4} />
          <Esqueleto altura={medida.linha + espaco.x6} />
          <Esqueleto altura={medida.linha * 3} />
        </View>
      ) : (
        <>
          <Entrada style={[styles.perfil, { backgroundColor: tema.superficie }]}>
            <Avatar nome={encomenda.referenciaPedido} />
            <View style={styles.flexivel}>
              <Text numberOfLines={2} style={[tipo.corpoForte, { color: tema.tinta }]}>{encomenda.referenciaPedido}</Text>
              <Text numberOfLines={2} style={[tipo.apoio, { color: tema.tintaFraca }]}>
                {[dataPedido(encomenda.entregaPrevista), encomenda.contatoOpcional].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {telefone.length >= 8 && (
              <BotaoIcone nome="phone" rotulo={`Ligar para ${encomenda.referenciaPedido}`} tema={tema} variante="suave"
                onPress={() => Linking.openURL(`tel:${telefone}`).catch(() => {})} />
            )}
          </Entrada>
          <Entrada indice={1} style={styles.bloco}><Andamento encomenda={encomenda} tema={tema} /></Entrada>

          {(encomenda.descricao || encomenda.itens?.length) ? (
            <>
              <TituloSecao titulo="Itens" />
              <CartaoV4 tema={tema} indice={2}>
                {encomenda.descricao ? <LinhaV4 tema={tema} icone="order" rotulo="Descrição" detalhe={encomenda.descricao} linhasDetalhe={6} /> : null}
                {(encomenda.itens ?? []).map((item, indice) => {
                  const preco = paraCentavos(item.precoUnitario);
                  const qtd = item.quantidade == null ? null : Number(item.quantidade);
                  const total = preco !== null && Number.isFinite(qtd) ? formatarCentavos(Math.round(preco * qtd)) : '—';
                  return (
                    <LinhaV4 key={item.id} tema={tema} divisoria={indice > 0 || Boolean(encomenda.descricao)}
                      produto={{ nome: item.descricaoSnapshot }} rotulo={item.descricaoSnapshot}
                      detalhe={Number.isFinite(qtd) ? `${quantidade.format(qtd)} × ${dinheiroPedido(item.precoUnitario)}` : 'Quantidade não informada'}
                      valor={total} />
                  );
                })}
              </CartaoV4>
            </>
          ) : null}

          <TituloSecao titulo="Dinheiro" />
          <CartaoV4 tema={tema} indice={3}>
            <LinhaV4 tema={tema} rotulo="Total combinado" valor={dinheiroPedido(encomenda.totalCombinado)} />
            {encomenda.vendaGeradaId ? (
              <LinhaV4 tema={tema} divisoria rotulo="Ver venda vinculada" icone="receive" cor={tema.sucesso}
                onPress={() => router.push({ pathname: '/historico/[id]', params: { id: encomenda.vendaGeradaId } })} />
            ) : null}
          </CartaoV4>

          {aberta ? (
            <View style={styles.bloco}>
              <NotaV4 tema={tema} cor={tema.atencao} icone="alert">
                Mudar a etapa e cancelar ainda não estão disponíveis no app.
              </NotaV4>
            </View>
          ) : null}
        </>
      )}
    </TelaV4>
  );
}

const styles = StyleSheet.create({
  flexivel: { flex: 1, minWidth: 0 },
  bloco: { marginTop: espaco.x6, gap: espaco.x3 },
  perfil: { flexDirection: 'row', alignItems: 'center', padding: espaco.x4, gap: espaco.x3, minHeight: medida.linha, borderRadius: raio.r28 },
  cartao: { borderRadius: raio.r28, padding: espaco.x4, gap: espaco.x3 },
  andamento: { flexDirection: 'row', gap: espaco.x1 },
  trilha: { height: espaco.x1, borderRadius: espaco.x0_5, marginBottom: espaco.x2 },
});
