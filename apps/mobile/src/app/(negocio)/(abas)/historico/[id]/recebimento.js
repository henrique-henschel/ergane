import { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSessao } from '../../../../../auth/ProvedorSessao';
import InformarRecebimento from '../../../../../screens/venda/InformarRecebimento';
import { temaAtual, tipo } from '../../../../../../theme';

export default function RotaInformarRecebimento() {
  const { id } = useLocalSearchParams();
  const vendaId = Array.isArray(id) ? id[0] : id;
  const { detalharVenda, registrarRecebimento } = useSessao();
  const [venda, setVenda] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const tema = temaAtual(useColorScheme());

  useEffect(() => {
    let ativo = true;
    setVenda(null);
    setCarregando(true);
    setErro('');

    if (!vendaId) {
      setErro('Venda não encontrada.');
      setCarregando(false);
      return () => {
        ativo = false;
      };
    }

    detalharVenda(vendaId)
      .then((dados) => {
        if (ativo) setVenda(dados);
      })
      .catch((falha) => {
        if (ativo) setErro(falha.message || 'Não foi possível carregar esta venda.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [detalharVenda, vendaId, tentativa]);

  if (carregando || !venda) {
    return (
      <SafeAreaView style={[styles.estadoTela, { backgroundColor: tema.fundo }]}>
        <View style={styles.estadoConteudo}>
          {carregando ? (
            <ActivityIndicator size="large" color={tema.tinta} accessibilityLabel="Carregando venda" />
          ) : (
            <>
              <Text style={[tipo.corpo, { color: tema.textoErro }]}>{erro || 'Venda não encontrada.'}</Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => setTentativa((valor) => valor + 1)}>
                <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Tentar novamente</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" onPress={() => router.back()}>
                <Text style={[tipo.apoio, { color: tema.link }]}>Voltar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (venda.situacao === 'CANCELADA') {
    return (
      <SafeAreaView style={[styles.estadoTela, { backgroundColor: tema.fundo }]}>
        <View style={styles.estadoConteudo}>
          <Text style={[tipo.corpo, { color: tema.textoErro }]}>Não é possível informar recebimento de uma venda cancelada.</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => router.back()}>
            <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Voltar à venda</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <InformarRecebimento
      venda={venda}
      onVoltar={() => router.back()}
      onConfirmarRecebimento={async (dados) => {
        await registrarRecebimento(dados);
        router.back();
      }}
    />
  );
}

const styles = StyleSheet.create({
  estadoTela: { flex: 1 },
  estadoConteudo: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 16 },
});
