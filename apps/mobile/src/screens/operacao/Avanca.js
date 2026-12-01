import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { espaco, marca, raio, temas, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { CartaoV4, LinhaV4, NotaV4, OpcoesV4, TelaV4 } from '../../components/TelaV4';

const planos = [{ id: 'anual', rotulo: 'Anual' }, { id: 'mensal', rotulo: 'Mensal' }];

export default function Avanca() {
  const tema = useTema();
  const [plano, definirPlano] = useState('anual');

  return (
    <TelaV4>
      <LinearGradient colors={[marca.forest, marca.lavandaTexto]} style={styles.apresentacao}>
        <Text style={[tipo.apoioForte, { color: marca.limeSuave }]}>Ergane Avança</Text>
        <Text accessibilityRole="header" style={[tipo.titulo, { color: temas.escuro.tinta }]}>Entenda seu negócio</Text>
        <Text style={[tipo.corpo, { color: temas.escuro.tintaSuave }]}>
          Proposta de 14 dias grátis para experimentar análises, relatórios e alertas.
        </Text>
      </LinearGradient>
      <CartaoV4 tema={tema}>
        <LinhaV4 tema={tema} rotulo="Análises de produtos e horários" icone="chart" cor={tema.sucesso} />
        <LinhaV4 tema={tema} divisoria rotulo="Relatórios em PDF e CSV" icone="download" cor={tema.info} />
        <LinhaV4 tema={tema} divisoria rotulo="Metas e alertas" icone="bell" cor={tema.atencao} />
      </CartaoV4>
      <Text accessibilityRole="header" style={[tipo.secao, { color: tema.tinta }]}>Depois do teste</Text>
      <OpcoesV4 tema={tema} grupo="Periodicidade" opcoes={planos} valor={plano} onChange={definirPlano} />
      <CartaoV4 tema={tema}>
        <LinhaV4 tema={tema} rotulo={plano === 'anual' ? 'Plano anual' : 'Plano mensal'}
          detalhe={plano === 'anual' ? 'Equivalente a R$ 24,08 por mês' : 'Cobrança mensal prevista'}
          valor={plano === 'anual' ? 'R$ 289,00/ano' : 'R$ 28,90/mês'} />
      </CartaoV4>
      <NotaV4 tema={tema}>Os valores fazem parte da proposta. A assinatura e o período de teste ainda estão indisponíveis.</NotaV4>
      <CartaoV4 tema={tema}>
        <LinhaV4 tema={tema} rotulo="O Dia a Dia continua grátis" icone="check"
          detalhe="Produtos, vendas, encomendas, recebimentos e histórico." cor={tema.sucesso} />
      </CartaoV4>
    </TelaV4>
  );
}

const styles = StyleSheet.create({
  apresentacao: { borderRadius: raio.r28, padding: espaco.x6, gap: espaco.x2 },
});
