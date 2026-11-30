import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { espaco, medida, raio, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { TelaV4 } from '../../components/TelaV4';
import { Botao, Icone } from '../../screens/acesso/componentes';

export default function RotaRestrito() {
  const tema = useTema();
  return (
    <TelaV4 rodape={<Botao onPress={() => router.dismissTo('/inicio')}>Voltar ao início</Botao>}>
      <View style={styles.conteudo}>
        <View style={[styles.icone, { backgroundColor: tema.elevada }]}>
          <Icone nome="lock" tamanho={espaco.x10} cor={tema.neutro[1]} />
        </View>
        <Text accessibilityRole="header" style={[tipo.titulo, styles.titulo, { color: tema.tinta }]}>
          Essa área é só para quem administra
        </Text>
        <Text style={[tipo.corpo, styles.texto, { color: tema.tintaSuave }]}>
          Peça a quem administra seu negócio para revisar seu acesso em Ajustes › Equipe.
        </Text>
      </View>
    </TelaV4>
  );
}

const styles = StyleSheet.create({
  conteudo: { marginTop: medida.linha + espaco.x2, alignItems: 'center' },
  icone: {
    width: medida.linha + espaco.x8, height: medida.linha + espaco.x8,
    alignItems: 'center', justifyContent: 'center', borderRadius: raio.pilula,
  },
  titulo: { marginTop: espaco.x6, textAlign: 'center' },
  texto: { marginTop: espaco.x2, textAlign: 'center' },
});
