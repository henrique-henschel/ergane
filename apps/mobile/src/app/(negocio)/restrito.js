import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { espaco, medida, tipo } from '../../../theme';
import { Entrada } from '../../components/Movimento';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { TelaV4 } from '../../components/TelaV4';
import { Botao, Icone } from '../../screens/acesso/componentes';

export default function RotaRestrito() {
  const tema = useTema();
  return (
    <TelaV4 rodape={<Botao onPress={() => router.dismissTo('/inicio')}>Voltar ao início</Botao>}>
      <Entrada style={styles.conteudo}>
        <View style={[styles.icone, { backgroundColor: tema.elevada }]}>
          <Icone nome="lock" tamanho={espaco.x10} cor={tema.neutro[1]} traco={medida.traco.produto} />
        </View>
        <Text accessibilityRole="header" style={[tipo.titulo, styles.titulo, { color: tema.tinta }]}>
          Essa área é só para quem administra
        </Text>
        <Text style={[tipo.corpo, styles.texto, { color: tema.tintaSuave }]}>
          Peça a quem administra seu negócio para revisar seu acesso em Ajustes › Equipe.
        </Text>
      </Entrada>
    </TelaV4>
  );
}

const styles = StyleSheet.create({
  conteudo: { marginTop: espaco.x10 + espaco.x8, alignItems: 'center' },
  icone: {
    width: medida.restrito, height: medida.restrito,
    alignItems: 'center', justifyContent: 'center', borderRadius: medida.restrito / 2,
  },
  titulo: { marginTop: espaco.x6, textAlign: 'center' },
  texto: { marginTop: espaco.x2, textAlign: 'center' },
});
