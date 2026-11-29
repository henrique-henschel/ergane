// UC07: lista de categorias do negócio com a quantidade de produtos ativos de cada uma,
// mais a linha "Sem categoria" (produtos sem associação continuam utilizáveis, CA1).

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { useSessao } from '../../auth/ProvedorSessao';
import { listarCategorias } from '../../services/categorias';
import { listarProdutos } from '../../services/produtos';
import { FILTROS_PRODUTOS_INICIAIS } from '../../utils/filtrosProdutos';

// Apenas visual: o ícone não é salvo na API
const ESTILOS_ICONE = [
  { termos: ['salgad', 'lanche', 'comida'], icone: 'silverware-fork-knife', fundo: '#FBE8CC', cor: '#9A5B13' },
  { termos: ['bebida', 'suco', 'refri', 'drink'], icone: 'cup-outline', fundo: '#E0ECFE', cor: '#2E66B8' },
  { termos: ['doce', 'sobremesa', 'bolo'], icone: 'cupcake', fundo: '#FCE7F3', cor: '#A8385D' },
];
export const ESTILO_PADRAO = { icone: 'tag-outline', fundo: '#EDEDEA', cor: '#5E5E5A' };

export function estiloDaCategoria(nome) {
  const texto = (nome || '').toLowerCase();
  return ESTILOS_ICONE.find((estilo) => estilo.termos.some((termo) => texto.includes(termo))) || ESTILO_PADRAO;
}

export function textoQuantidade(quantidade) {
  return `${quantidade} ${quantidade === 1 ? 'produto' : 'produtos'}`;
}

export default function Categorias({ onVoltar, onNovaCategoria, onSelecionarCategoria, onAbrirSemCategoria }) {
  const [fontesCarregadas] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const { requisitar } = useSessao();

  const [estado, setEstado] = useState({ estado: 'carregando', categorias: [], erro: null });
  const [semCategoria, setSemCategoria] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  const fontRegular = fontesCarregadas ? 'PlusJakartaSans_400Regular' : undefined;
  const fontMedium = fontesCarregadas ? 'PlusJakartaSans_500Medium' : undefined;
  const fontSemiBold = fontesCarregadas ? 'PlusJakartaSans_600SemiBold' : undefined;

  useEffect(() => {
    let ativa = true;
    setEstado((atual) => ({ ...atual, estado: 'carregando', erro: null }));
    listarCategorias(requisitar)
      .then((categorias) => {
        if (ativa) setEstado({ estado: 'pronto', categorias: categorias || [], erro: null });
      })
      .catch((erro) => {
        if (ativa) setEstado((atual) => ({ ...atual, estado: 'erro', erro: erro.message }));
      });
    // Contagem de "Sem categoria" reaproveita a consulta do UC04; se falhar, a linha fica sem número
    listarProdutos(requisitar, { ...FILTROS_PRODUTOS_INICIAIS, categoria: 'sem' }, 0)
      .then((pagina) => {
        if (ativa) setSemCategoria(pagina.totalRegistros);
      })
      .catch(() => {
        if (ativa) setSemCategoria(null);
      });
    return () => {
      ativa = false;
    };
  }, [requisitar, tentativa]);

  function renderLinha({ chave, nome, quantidade, estilo, onPress, ultimo }) {
    const Conteiner = onPress ? TouchableOpacity : View;
    return (
      <View key={chave}>
        <Conteiner
          activeOpacity={0.75}
          style={styles.linha}
          onPress={onPress}
          accessibilityRole={onPress ? 'button' : undefined}
        >
          <View style={[styles.iconeBox, { backgroundColor: estilo.fundo }]}>
            <MaterialCommunityIcons name={estilo.icone} size={20} color={estilo.cor} />
          </View>
          <View style={styles.linhaInfo}>
            <Text numberOfLines={1} style={[styles.linhaNome, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
              {nome}
            </Text>
            {quantidade !== null && quantidade !== undefined ? (
              <Text style={[styles.linhaQuantidade, fontRegular ? { fontFamily: fontRegular } : null]}>
                {textoQuantidade(quantidade)}
              </Text>
            ) : null}
          </View>
          {onPress ? <MaterialCommunityIcons name="chevron-right" size={20} color="#B5B5AF" /> : null}
        </Conteiner>
        {!ultimo && <View style={styles.divisor} />}
      </View>
    );
  }

  function renderLista() {
    if (estado.estado === 'carregando') {
      return (
        <View style={styles.estado}>
          <ActivityIndicator color="#171716" accessibilityLabel="Carregando categorias" />
        </View>
      );
    }

    if (estado.estado === 'erro') {
      return (
        <View style={styles.estado}>
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.estadoTexto, fontRegular ? { fontFamily: fontRegular } : null]}
          >
            {estado.erro || 'Não foi possível carregar as categorias.'}
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.botaoEstado}
            onPress={() => setTentativa((atual) => atual + 1)}
            accessibilityRole="button"
          >
            <Text style={[styles.textoBotaoEstado, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
              Tentar de novo
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return [
      ...estado.categorias.map((categoria) =>
        renderLinha({
          chave: categoria.id,
          nome: categoria.nome,
          quantidade: categoria.quantidadeProdutos,
          estilo: estiloDaCategoria(categoria.nome),
          onPress: onSelecionarCategoria ? () => onSelecionarCategoria(categoria) : undefined,
          ultimo: false,
        })
      ),
      renderLinha({
        chave: 'sem-categoria',
        nome: 'Sem categoria',
        quantidade: semCategoria,
        estilo: ESTILO_PADRAO,
        onPress: onAbrirSemCategoria,
        ultimo: true,
      }),
    ];
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
        <View style={styles.topo}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.botaoCircular}
            onPress={onVoltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <MaterialCommunityIcons name="chevron-left" size={24} color="#171716" />
          </TouchableOpacity>

          <Text accessibilityRole="header" style={[styles.titulo, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
            Categorias
          </Text>

          {onNovaCategoria ? (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.botaoCircular}
              onPress={onNovaCategoria}
              accessibilityRole="button"
              accessibilityLabel="Nova categoria"
            >
              <MaterialCommunityIcons name="plus" size={22} color="#171716" />
            </TouchableOpacity>
          ) : (
            <View style={styles.espacoBotao} />
          )}
        </View>

        <View style={styles.cardLista}>{renderLista()}</View>

        <View style={styles.cardAviso}>
          <MaterialCommunityIcons name="information-outline" size={18} color="#5B428A" />
          <Text style={[styles.cardAvisoTexto, fontMedium ? { fontFamily: fontMedium } : null]}>
            Só dá para apagar uma categoria sem produtos. Com produtos, mova-os antes ou renomeie a categoria.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F5F0',
  },
  conteudo: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 14 : 14,
    paddingBottom: 32,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  botaoCircular: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  espacoBotao: {
    width: 42,
    height: 42,
  },
  titulo: {
    fontSize: 18,
    fontWeight: '600',
    color: '#171716',
  },
  cardLista: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  iconeBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linhaInfo: {
    flex: 1,
    minWidth: 0,
  },
  linhaNome: {
    fontSize: 15,
    fontWeight: '600',
    color: '#171716',
  },
  linhaQuantidade: {
    fontSize: 12,
    color: '#7C7C77',
    marginTop: 2,
  },
  divisor: {
    height: 1,
    backgroundColor: '#F2F1EC',
  },
  estado: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  estadoTexto: {
    fontSize: 14,
    color: '#7C7C77',
    textAlign: 'center',
  },
  botaoEstado: {
    marginTop: 12,
    minHeight: 40,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: '#F2F1EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotaoEstado: {
    fontSize: 13,
    fontWeight: '600',
    color: '#171716',
  },
  cardAviso: {
    backgroundColor: '#F2ECFA',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardAvisoTexto: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
    color: '#4F3A75',
  },
});
