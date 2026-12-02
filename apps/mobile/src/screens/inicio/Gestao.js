import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, raio, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useSessao } from '../../auth/ProvedorSessao';
import BarraNavegacao from '../../components/BarraNavegacao';
import { Entrada } from '../../components/Movimento';
import { CabecalhoV4, TituloGrande } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
import { Icone } from '../acesso/componentes';

const atalhos = [
  { rota: '/produtos', titulo: 'Produtos', descricao: 'Catálogo e estoque', icone: 'box', cor: 'atencao' },
  { rota: '/categorias', titulo: 'Categorias', descricao: 'Organize seus produtos', icone: 'tag', cor: 'info' },
  { rota: '/encomendas', titulo: 'Encomendas', descricao: 'Pedidos e entregas', icone: 'order', cor: 'azul' },
  { rota: '/a-receber', titulo: 'A receber', descricao: 'Saldos em aberto', icone: 'receive', cor: 'info' },
  { rota: '/historico', titulo: 'Vendas', descricao: 'Histórico e detalhes', icone: 'list', cor: 'sucesso' },
  { rota: '/conferir', titulo: 'Conferir o dia', descricao: 'Vendas × recebimentos', icone: 'check', cor: 'atencao' },
  { rota: '/equipe', titulo: 'Equipe', descricao: 'Acessos e permissões', icone: 'team', cor: 'sucesso' },
  { rota: '/exportar', titulo: 'Exportar', descricao: 'PDF e CSV', icone: 'download', cor: 'neutro' },
  { rota: '/alertas', titulo: 'Avisos', descricao: 'Atualizações e justificativas', icone: 'bell', cor: 'atencao' },
  { rota: '/assistente', titulo: 'Thiago', descricao: 'Pergunte sobre o negócio', icone: 'spark', cor: 'info' },
];

function voltar() {
  if (router.canGoBack()) router.back();
  else router.replace('/inicio');
}

/** Gestão (Gestao.png): grade de 2 colunas com os atalhos do negócio; a barra mantém "Início" ativo. */
export default function Gestao() {
  const tema = useTema();
  const { conta } = useSessao();
  const { bottom, left, right } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const largura = grade.duasColunas(width - left - right);

  return (
    <View style={[styles.tela, { backgroundColor: tema.fundo }]}>
      <ScrollView contentContainerStyle={[styles.conteudo, { paddingBottom: Math.max(grade.rodapeComNav, bottom + medida.nav.altura + espaco.x8) }]}>
        <CabecalhoV4 tema={tema} onVoltar={voltar} alinhamento="esquerda" />
        <TituloGrande titulo="Gestão" tema={tema}
          subtitulo={conta?.nome ? `Tudo do ${conta.nome} em um lugar.` : 'Seu negócio em um só lugar.'} />
        <View style={styles.grade}>
          {atalhos.map(({ rota, titulo, descricao, icone, cor }, indice) => {
            const [fundo, tinta] = tema[cor];
            return (
              <Entrada key={rota} indice={indice} style={{ width: largura }}>
                <Tocavel accessibilityRole="button" accessibilityLabel={`${titulo}. ${descricao}`} haptico
                  onPress={() => router.push(rota)} style={[styles.cartao, { backgroundColor: tema.superficie }]}>
                  <View style={[styles.icone, { backgroundColor: fundo }]}>
                    <Icone nome={icone} cor={tinta} />
                  </View>
                  <View>
                    <Text numberOfLines={1} style={[tipo.corpoForte, { color: tema.tinta }]}>{titulo}</Text>
                    <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaSuave }]}>{descricao}</Text>
                  </View>
                </Tocavel>
              </Entrada>
            );
          })}
        </View>
      </ScrollView>
      <BarraNavegacao abaAtiva="inicio" aplicarAreaSegura={false} aoSelecionarAtiva={() => router.dismissTo('/inicio')} />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { paddingHorizontal: grade.margem },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: grade.gutter, marginTop: grade.secaoTopo },
  cartao: {
    minHeight: medida.linha * 2 + espaco.x2, borderRadius: raio.r28, padding: espaco.x4,
    justifyContent: 'space-between', gap: espaco.x6,
  },
  icone: { width: medida.chip, height: medida.chip, borderRadius: medida.chip / 2, alignItems: 'center', justifyContent: 'center' },
});
