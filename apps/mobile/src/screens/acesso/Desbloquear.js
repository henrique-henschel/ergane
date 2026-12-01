import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { acesso, espaco, marca, raio, tipo } from '../../../theme';
import {
  AvatarNegocio,
  Botao,
  ErroOperacao,
  Icone,
  TelaAcesso,
  useOperacao,
  useTemaAcesso,
} from './componentes';

export function Desbloquear({ onDesbloquear, onSenha, nomeConta, nomeUsuario, mensagem }) {
  const tema = useTemaAcesso();
  const operacao = useOperacao();
  return (
    <TelaAcesso rodape={(
      <>
        <Botao variante="secundario" desabilitado={operacao.carregando} onPress={onSenha}>
          Entrar com senha
        </Botao>
        <Text style={[tipo.apoio, styles.nota, { color: tema.tintaFraca }]}>
          Por segurança, pedimos a senha a cada 30 dias ou quando a biometria do aparelho muda.
        </Text>
      </>
    )}>
      <View style={styles.conteudo}>
        <View style={styles.respiroSuperior} />
        <View style={styles.identidade}>
          <AvatarNegocio nome={nomeConta} grande />
          <Text accessibilityRole="header" style={[tipo.secao, styles.titulo, { color: tema.tinta }]}>
            {nomeConta || 'Desbloquear o Ergane'}
          </Text>
          {nomeUsuario && <Text style={[tipo.corpo, styles.nota, { color: tema.tintaFraca }]}>{nomeUsuario}</Text>}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Desbloquear com biometria"
          accessibilityState={{ busy: operacao.carregando, disabled: operacao.carregando }}
          disabled={operacao.carregando}
          onPress={() => operacao.executar(onDesbloquear)}
          style={({ pressed }) => [styles.alvoBiometria, pressed && styles.pressionado]}
        >
          <View style={styles.circulo}>
            {operacao.carregando
              ? <ActivityIndicator color={marca.forest} />
              : <Icone nome="face" cor={marca.forest} tamanho={acesso.iconeDesbloquear} />}
          </View>
          <Text style={[tipo.corpoForte, styles.nota, { color: tema.tinta }]}>
            Toque para desbloquear
          </Text>
        </Pressable>
        {mensagem && <Text style={[tipo.apoio, styles.nota, { color: tema.tintaFraca }]}>{mensagem}</Text>}
        <ErroOperacao erro={operacao.erro} alternativa="A biometria não pôde ser confirmada. Tente novamente ou use a senha." />
        <View style={styles.respiroInferior} />
      </View>
    </TelaAcesso>
  );
}

const styles = StyleSheet.create({
  conteudo: { flexGrow: 1 },
  respiroSuperior: { flexGrow: 1, minHeight: espaco.x8 },
  respiroInferior: { flexGrow: 2, minHeight: espaco.x6 },
  identidade: { alignItems: 'center' },
  titulo: { marginTop: espaco.x4, textAlign: 'center' },
  nota: { textAlign: 'center' },
  alvoBiometria: { alignItems: 'center', gap: espaco.x4, marginTop: acesso.avatarGrande, marginBottom: espaco.x4 },
  pressionado: { opacity: 0.76 },
  circulo: {
    width: acesso.desbloquear,
    height: acesso.desbloquear,
    borderRadius: raio.pilula,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: marca.limeSuave,
  },
});
