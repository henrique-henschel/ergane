import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { espaco, grade, marca, medida, numero, raio, temas, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { RodapeFixo, TituloSecao } from '../../components/Blocos';
import { Radio, Selo } from '../../components/Controles';
import { Entrada } from '../../components/Movimento';
import { BotaoIcone, NotaV4, voltarPara } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
import { Botao, Icone } from '../acesso/componentes';

const escuro = temas.escuro;
const etapas = [
  { titulo: 'Hoje: tudo liberado', texto: 'Análises de produtos e horários, relatórios em PDF e CSV, metas e alertas.', icone: 'chart', cor: marca.limeSuave },
  { titulo: 'Dia 12: avisamos você', texto: 'Um lembrete 2 dias antes do fim. Sem surpresa.', icone: 'bell', cor: marca.lavanda },
  { titulo: 'Dia 14: você decide', texto: 'Assina, ou volta ao Dia a Dia gratuito. Nenhum dado é apagado.', icone: 'checkCirculo', cor: marca.pessego },
];
const planos = [
  { id: 'anual', rotulo: 'Anual', preco: 'R$ 289', periodo: '/ano', detalhe: 'R$ 24,08 por mês', selo: '−17%' },
  { id: 'mensal', rotulo: 'Mensal', preco: 'R$ 28,90', periodo: '/mês', detalhe: 'Cancele quando quiser' },
];

function CartaoPlano({ plano, selecionado, onPress }) {
  const tema = useTema();
  const cores = selecionado ? (tema.nome === 'escuro' ? temas.claro : escuro) : tema;
  const fundo = selecionado ? (tema.nome === 'escuro' ? temas.claro.superficie : tema.cta) : tema.superficie;
  return (
    <Tocavel accessibilityRole="radio" accessibilityState={{ checked: selecionado }} haptico onPress={onPress}
      accessibilityLabel={`${plano.rotulo}, ${plano.preco}${plano.periodo}, ${plano.detalhe}`}
      style={[styles.plano, { backgroundColor: fundo }]}>
      {plano.selo ? <View style={styles.seloPlano}><Selo texto={plano.selo} cor={[marca.roxo, escuro.tinta]} /></View> : null}
      <View style={styles.linha}>
        <Text style={[tipo.corpoForte, styles.flexivel, { color: cores.tinta }]}>{plano.rotulo}</Text>
        <Radio marcado={selecionado} tema={selecionado ? { ...cores, tinta: marca.limeSuave } : cores} />
      </View>
      <Text style={[tipo.secao, numero, { color: cores.tinta }]}>
        {plano.preco}<Text style={[tipo.apoio, { color: cores.tintaSuave }]}>{plano.periodo}</Text>
      </Text>
      <Text style={[tipo.apoio, { color: cores.tintaSuave }]}>{plano.detalhe}</Text>
    </Tocavel>
  );
}

/** Assinatura Avança (Avanca.png). A assinatura ainda não existe no serviço: o CTA fica desabilitado. */
export default function Avanca() {
  const tema = useTema();
  const [plano, definirPlano] = useState('anual');
  const [alturaRodape, definirAlturaRodape] = useState(0);
  const escolhido = planos.find(({ id }) => id === plano);

  return (
    <View style={[styles.tela, { backgroundColor: tema.fundo }]}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: alturaRodape + espaco.x4 }}>
        <LinearGradient colors={[marca.forest, marca.forest, marca.lavandaTexto]} locations={[0, 0.6, 1]}
          start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={styles.hero}>
          <BotaoIcone nome="close" rotulo="Fechar" variante="imersiva" onPress={() => voltarPara('/ajustes')} />
          <Entrada style={styles.heroTexto}>
            <Text style={[tipo.apoio, styles.centro, { color: escuro.tintaSuave }]}>Ergane Avança</Text>
            <Text accessibilityRole="header" style={[tipo.titulo, styles.centro, { color: escuro.tinta }]}>
              Entenda seu negócio{'\n'}por <Text style={[styles.destaque, { color: marca.forest, backgroundColor: marca.limeSuave }]}> 14 dias grátis </Text>
            </Text>
          </Entrada>
          <View style={styles.etapas}>
            {etapas.map((etapa, indice) => (
              <Entrada key={etapa.titulo} indice={indice + 1} style={styles.etapa}>
                <View style={styles.trilhaEtapa}>
                  <View style={[styles.iconeEtapa, { backgroundColor: etapa.cor }]}>
                    <Icone nome={etapa.icone} cor={marca.forest} />
                  </View>
                  {indice < etapas.length - 1 && <View style={[styles.conector, { backgroundColor: escuro.tintaMuitoFraca }]} />}
                </View>
                <View style={styles.flexivel}>
                  <Text style={[tipo.corpoForte, { color: escuro.tinta }]}>{etapa.titulo}</Text>
                  <Text style={[tipo.apoio, { color: escuro.tintaSuave }]}>{etapa.texto}</Text>
                </View>
              </Entrada>
            ))}
          </View>
        </LinearGradient>

        <View style={styles.conteudo}>
          <TituloSecao titulo="Depois do teste" tema={tema} />
          <View accessibilityRole="radiogroup" accessibilityLabel="Plano" style={styles.planos}>
            {planos.map((item) => (
              <CartaoPlano key={item.id} plano={item} selecionado={plano === item.id} onPress={() => definirPlano(item.id)} />
            ))}
          </View>
          <View style={[styles.cartao, { backgroundColor: tema.superficie }]}>
            <Text style={[tipo.corpoForte, { color: tema.tinta }]}>O Dia a Dia continua grátis</Text>
            <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>
              Produtos, vendas, encomendas, recebimentos e histórico. Sem limite de produtos ou vendas, também offline.
            </Text>
          </View>
          <View style={styles.selos}>
            <Selo texto="Sem cartão de crédito" cor={tema.sucesso} />
          </View>
          <NotaV4 tema={tema} cor={tema.atencao} icone="alert">
            A assinatura e o período de teste ainda não estão disponíveis no app.
          </NotaV4>
        </View>
      </ScrollView>
      <RodapeFixo onAltura={definirAlturaRodape}>
        <Botao desabilitado rotulo="Começar 14 dias grátis, indisponível">Começar 14 dias grátis</Botao>
        <Text style={[tipo.apoio, styles.centro, { color: tema.tintaFraca }]}>
          Depois do teste, {escolhido.preco}{escolhido.periodo === '/ano' ? ' por ano' : ' por mês'}, só se você assinar. Pode ser cancelado quando quiser, sem perder dados.
        </Text>
      </RodapeFixo>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  flexivel: { flex: 1, minWidth: 0 },
  centro: { textAlign: 'center' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  hero: {
    paddingHorizontal: grade.margem, paddingTop: espaco.x4, paddingBottom: espaco.x8,
    borderBottomLeftRadius: raio.r32, borderBottomRightRadius: raio.r32, gap: espaco.x6,
  },
  heroTexto: { gap: espaco.x2 },
  destaque: { borderRadius: raio.r12, overflow: 'hidden' },
  etapas: { gap: 0 },
  etapa: { flexDirection: 'row', gap: espaco.x4 },
  trilhaEtapa: { alignItems: 'center' },
  iconeEtapa: { width: medida.lead + espaco.x2, height: medida.lead + espaco.x2, borderRadius: raio.r14, alignItems: 'center', justifyContent: 'center' },
  conector: { width: StyleSheet.hairlineWidth * 2, flex: 1, minHeight: espaco.x4 },
  conteudo: { paddingHorizontal: grade.margem, gap: espaco.x4 },
  planos: { flexDirection: 'row', gap: grade.gutter },
  plano: { flex: 1, minWidth: 0, borderRadius: raio.r28, padding: espaco.x5, gap: espaco.x1 },
  seloPlano: { position: 'absolute', top: -espaco.x3, right: espaco.x4 },
  cartao: { borderRadius: raio.r28, padding: espaco.x5, gap: espaco.x1 },
  selos: { alignItems: 'center' },
});
