import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, raio, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import BarraNavegacao from '../../components/BarraNavegacao';
import { Icone } from '../acesso/componentes';

const atalhos = [
  { rota: '/produtos', titulo: 'Produtos', descricao: 'Catálogo e estoque', icone: 'box', cor: 'atencao' },
  { rota: '/categorias', titulo: 'Categorias', descricao: 'Organize seus produtos', icone: 'tag', cor: 'info' },
  { rota: '/encomendas', titulo: 'Encomendas', descricao: 'Pedidos e entregas', icone: 'order', cor: 'azul' },
  { rota: '/a-receber', titulo: 'A receber', descricao: 'Saldos em aberto', icone: 'receive', cor: 'info' },
  { rota: '/historico', titulo: 'Vendas', descricao: 'Histórico e detalhes', icone: 'list', cor: 'sucesso' },
  { rota: '/conferir', titulo: 'Conferir o dia', descricao: 'Vendas e recebimentos', icone: 'check', cor: 'atencao' },
  { rota: '/equipe', titulo: 'Equipe', descricao: 'Acessos e permissões', icone: 'team', cor: 'azul' },
  { rota: '/exportar', titulo: 'Exportar', descricao: 'Relatório de vendas', icone: 'download', cor: 'neutro' },
  { rota: '/alertas', titulo: 'Avisos', descricao: 'Atualizações e justificativas', icone: 'bell', cor: 'atencao' },
  { rota: '/assistente', titulo: 'Thiago', descricao: 'Assistente de IA', icone: 'spark', cor: 'info' },
];

function voltar() {
  if (router.canGoBack()) router.back();
  else router.replace('/inicio');
}

export default function Gestao() {
  const tema = useTema();
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={[styles.tela, { backgroundColor: tema.fundo }]}>
      <ScrollView contentContainerStyle={[styles.conteudo, { paddingBottom: Math.max(grade.rodapeComNav, bottom + medida.nav.altura + espaco.x8) }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={voltar}
          style={[styles.voltar, { backgroundColor: tema.superficie }]}>
          <Icone nome="back" cor={tema.tinta} />
        </Pressable>
        <Text accessibilityRole="header" style={[tipo.titulo, styles.titulo, { color: tema.tinta }]}>Gestão</Text>
        <Text style={[tipo.corpo, { color: tema.tintaSuave }]}>Seu negócio em um só lugar.</Text>
        <View style={styles.grade}>
          {atalhos.map(({ rota, titulo, descricao, icone, cor }) => {
            const [fundo, tinta] = tema[cor];
            return (
              <Pressable key={rota} accessibilityRole="button" onPress={() => router.push(rota)}
                style={[styles.cartao, { backgroundColor: tema.superficie }]}>
                <View style={[styles.icone, { backgroundColor: fundo }]}>
                  <Icone nome={icone} cor={tinta} />
                </View>
                <View>
                  <Text numberOfLines={2} style={[tipo.corpoForte, { color: tema.tinta }]}>{titulo}</Text>
                  <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaSuave }]}>{descricao}</Text>
                </View>
              </Pressable>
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
  voltar: { width: medida.botaoIcone, height: medida.botaoIcone, borderRadius: raio.r24, alignItems: 'center', justifyContent: 'center' },
  titulo: { marginTop: espaco.x4, marginBottom: espaco.x2 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: grade.gutter, marginTop: espaco.x8 },
  cartao: { width: '47%', minHeight: medida.linha * 2 + espaco.x2, borderRadius: raio.r28, padding: espaco.x4, justifyContent: 'space-between', gap: espaco.x4 },
  icone: { width: medida.chip, height: medida.chip, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
});
