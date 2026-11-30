import { useCallback, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSessao } from '../../../../auth/ProvedorSessao';
import DetalheVenda from '../../../../screens/venda/DetalheVenda';
import { temaAtual, tipo } from '../../../../../theme';

function EstadoCarregamento({ carregando, erro, tentarNovamente }) {
  const tema = temaAtual(useColorScheme());

  return (
    <SafeAreaView style={[styles.estadoTela, { backgroundColor: tema.fundo }]}>
      <View style={styles.estadoConteudo}>
        {carregando ? (
          <ActivityIndicator size="large" color={tema.tinta} accessibilityLabel="Carregando venda" />
        ) : (
          <>
            <Text style={[tipo.corpo, { color: tema.textoErro }]}>{erro}</Text>
            <TouchableOpacity accessibilityRole="button" onPress={tentarNovamente} style={styles.botaoTentar}>
              <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Tentar novamente</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={() => router.dismissTo('/historico')}>
              <Text style={[tipo.apoio, { color: tema.link }]}>Voltar ao histórico</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

export default function RotaDetalheVenda() {
  const { id } = useLocalSearchParams();
  const vendaId = Array.isArray(id) ? id[0] : id;
  const { detalharVenda } = useSessao();
  const [venda, setVenda] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useFocusEffect(
    useCallback(() => {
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
    }, [detalharVenda, vendaId, tentativa])
  );

  if (carregando || !venda) {
    return (
      <EstadoCarregamento
        carregando={carregando}
        erro={erro || 'Venda não encontrada.'}
        tentarNovamente={() => setTentativa((valor) => valor + 1)}
      />
    );
  }

  return (
    <DetalheVenda
      venda={venda}
      onVoltar={() => router.back()}
      onInformarRecebimento={() =>
        router.push({ pathname: '/historico/[id]/recebimento', params: { id: vendaId } })
      }
    />
  );
}

const styles = StyleSheet.create({
  estadoTela: { flex: 1 },
  estadoConteudo: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 16 },
  botaoTentar: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
});
