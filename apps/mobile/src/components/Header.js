import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { criarUseEstilos } from '../hooks/useTema';

export default function Header({
  onVoltar,
  onNotificationsPress = () => router.push('/alertas'),
  onIAPress = () => router.push('/assistente'),
  modoVoltar = false,
  usarChevronVoltar = false,
}) {
  const styles = useEstilos();

  return (
    <View style={styles.container}>

      {/* Casa ou seta de voltar */}
      <TouchableOpacity
        style={styles.iconeCircular}
        onPress={onVoltar}
        disabled={!onVoltar}
        accessibilityRole="button"
        accessibilityLabel={modoVoltar ? 'Voltar' : 'Início'}
        accessibilityState={{ disabled: !onVoltar }}
        hitSlop={4}
      >
        {modoVoltar ? (
          usarChevronVoltar ? (
            <View style={styles.chevronVoltar} />
          ) : (
            <Image
              source={require('../../assets/retornar.png')}
              style={styles.iconeCasa}
              resizeMode="contain"
            />
          )
        ) : (
          <Image
            source={require('../../assets/lar.png')}
            style={styles.iconeCasa}
            resizeMode="contain"
          />
        )}
      </TouchableOpacity>

      {/* Notificações e IA */}
      <View style={styles.acoesDireita}>

        <TouchableOpacity
          style={[styles.iconeCircular, !onNotificationsPress && styles.indisponivel]}
          onPress={onNotificationsPress}
          disabled={!onNotificationsPress}
          accessibilityRole="button"
          accessibilityLabel="Notificações"
          accessibilityState={{ disabled: !onNotificationsPress }}
        >
          <Image
            source={require('../../assets/notificacao.png')}
            style={styles.iconeNotificacao}
            resizeMode="contain"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.botaoIA, !onIAPress && styles.indisponivel]}
          onPress={onIAPress}
          disabled={!onIAPress}
          accessibilityRole="button"
          accessibilityLabel="Abrir Thiago, assistente de IA"
          accessibilityState={{ disabled: !onIAPress }}
        >
          <Image
            source={require('../../assets/brilhar.png')}
            style={styles.iconeIA}
            resizeMode="contain"
          />

          <Text style={styles.textoIA}>IA</Text>
        </TouchableOpacity>

      </View>
    </View>
  );
}

// Os ícones são PNG de traço escuro: tintColor os pinta com a tinta do tema (aparecem no escuro).
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  indisponivel: { opacity: 0.55 },
  container: {
    width: '100%',
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  iconeCircular: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: tema.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setaVoltar: {
    fontSize: 32,
    color: tema.link,
    lineHeight: 36,
    marginTop: -3,
  },
  chevronVoltar: {
    width: 10,
    height: 10,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: tema.tinta,
    transform: [{ rotate: '45deg' }],
    marginLeft: 3,
  },
  acoesDireita: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconeCasa: {
    width: 22,
    height: 22,
    tintColor: tema.tinta,
  },
  iconeNotificacao: {
    width: 20,
    height: 20,
    tintColor: tema.tinta,
  },
  botaoIA: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tema.info[0],
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  iconeIA: {
    width: 16,
    height: 16,
    tintColor: tema.info[1],
  },
  textoIA: {
    fontSize: 12,
    fontWeight: '600',
    color: tema.info[1],
  },
}));
