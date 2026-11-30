import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text } from 'react-native';

import { acesso, espaco, marca, tipo } from '../../../theme';
import { Botao, Nota, TelaAcesso } from './componentes';

export function BoasVindas({ onEntrar, onCriarConta, mensagem }) {
  const emFoco = useIsFocused();
  return (
    <TelaAcesso
      cor={marca.forest}
      rodape={(
        <>
          {mensagem && <Nota>{mensagem}</Nota>}
          <Botao variante="destaque" onPress={onCriarConta}>Criar conta grátis</Botao>
          <Botao variante="contorno" onPress={onEntrar}>Já tenho conta</Botao>
        </>
      )}
    >
      {emFoco && <StatusBar style="light" />}
      <Text style={[tipo.titulo, styles.marca]}>ergane</Text>
      <Text accessibilityRole="header" style={[tipo.titulo, styles.titulo]}>
        {'Seu negócio,\nno seu ritmo.'}
      </Text>
      <Text style={[tipo.corpo, styles.subtitulo]}>
        Venda, acompanhe encomendas e entenda seus números.
      </Text>
    </TelaAcesso>
  );
}

const styles = StyleSheet.create({
  marca: { color: marca.limeSuave, marginTop: espaco.x2 },
  titulo: { color: acesso.marcaTexto, marginTop: espaco.x10 },
  subtitulo: { color: acesso.marcaTextoSuave, marginTop: espaco.x3 },
});
