// UC07: lista de categorias do negócio com a quantidade de produtos ativos de cada uma,
// mais a linha "Sem categoria" (produtos sem associação continuam utilizáveis, CA1).

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { SafeAreaView } from 'react-native-safe-area-context';
import { espaco, grade, medida, raio, tipo } from '../../../theme';
import { useSessao } from '../../auth/ProvedorSessao';
import { listarCategorias } from '../../services/categorias';
import { listarProdutos } from '../../services/produtos';
import { FILTROS_PRODUTOS_INICIAIS } from '../../utils/filtrosProdutos';
import { criarUseEstilos, useTema } from '../../hooks/useTema';

// Apenas visual: o ícone não é salvo na API. Cores da categoria vêm de tema.categoria (tokens.md).
const ESTILOS_ICONE = [
  { termos: ['salgad', 'lanche', 'comida'], icone: 'silverware-fork-knife', paleta: 'salgados' },
  { termos: ['bebida', 'suco', 'refri', 'drink'], icone: 'cup-outline', paleta: 'bebidas' },
  { termos: ['doce', 'sobremesa', 'bolo'], icone: 'cupcake', paleta: 'doces' },
];
const ESTILO_PADRAO = { icone: 'tag-outline', paleta: 'outros' };

function comCores({ icone, paleta }, tema) {
  const [fundo, cor] = tema.categoria[paleta];
  return { icone, fundo, cor };
}

export function estiloPadraoCategoria(tema) {
  return comCores(ESTILO_PADRAO, tema);
}

export function estiloDaCategoria(nome, tema) {
  const texto = (nome || '').toLowerCase();
  const estilo = ESTILOS_ICONE.find((opcao) => opcao.termos.some((termo) => texto.includes(termo))) || ESTILO_PADRAO;
  return comCores(estilo, tema);
}

export function textoQuantidade(quantidade) {
  return `${quantidade} ${quantidade === 1 ? 'produto' : 'produtos'}`;
}

export default function Categorias({ onVoltar, onNovaCategoria, onSelecionarCategoria, onAbrirSemCategoria }) {
  const { requisitar } = useSessao();
  const tema = useTema();
  const styles = useEstilos();

  const [estado, setEstado] = useState({ estado: 'carregando', categorias: [], erro: null });
  const [semCategoria, setSemCategoria] = useState(null);
  const [tentativa, setTentativa] = useState(0);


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
            <Text numberOfLines={1} style={styles.linhaNome}>
              {nome}
            </Text>
            {quantidade !== null && quantidade !== undefined ? (
              <Text style={styles.linhaQuantidade}>
                {textoQuantidade(quantidade)}
              </Text>
            ) : null}
          </View>
          {onPress ? <MaterialCommunityIcons name="chevron-right" size={20} color={tema.tintaMuitoFraca} /> : null}
        </Conteiner>
        {!ultimo && <View style={styles.divisor} />}
      </View>
    );
  }

  function renderLista() {
    if (estado.estado === 'carregando') {
      return (
        <View style={styles.estado}>
          <ActivityIndicator color={tema.tinta} accessibilityLabel="Carregando categorias" />
        </View>
      );
    }

    if (estado.estado === 'erro') {
      return (
        <View style={styles.estado}>
          <Text
            accessibilityLiveRegion="polite"
            style={styles.estadoTexto}
          >
            {estado.erro || 'Não foi possível carregar as categorias.'}
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.botaoEstado}
            onPress={() => setTentativa((atual) => atual + 1)}
            accessibilityRole="button"
          >
            <Text style={styles.textoBotaoEstado}>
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
          estilo: estiloDaCategoria(categoria.nome, tema),
          onPress: onSelecionarCategoria ? () => onSelecionarCategoria(categoria) : undefined,
          ultimo: false,
        })
      ),
      renderLinha({
        chave: 'sem-categoria',
        nome: 'Sem categoria',
        quantidade: semCategoria,
        estilo: estiloPadraoCategoria(tema),
        onPress: onAbrirSemCategoria,
        ultimo: true,
      }),
    ];
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
        <View style={styles.topo}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.botaoCircular}
            onPress={onVoltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <MaterialCommunityIcons name="chevron-left" size={24} color={tema.tinta} />
          </TouchableOpacity>

          <Text accessibilityRole="header" numberOfLines={1} style={styles.titulo}>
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
              <MaterialCommunityIcons name="plus" size={22} color={tema.tinta} />
            </TouchableOpacity>
          ) : (
            <View style={styles.espacoBotao} />
          )}
        </View>

        <View style={styles.cardLista}>{renderLista()}</View>

        <View style={styles.cardAviso}>
          <MaterialCommunityIcons name="information-outline" size={18} color={tema.info[1]} />
          <Text style={styles.cardAvisoTexto}>
            Só dá para apagar uma categoria sem produtos. Com produtos, mova-os antes ou renomeie a categoria.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Cores do V4 (CategoriasLista.png): card em superfície sobre o fundo (profundidade sem sombra),
// aviso no par semântico "info".
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tema.fundo,
  },
  conteudo: {
    paddingHorizontal: grade.margem,
    paddingBottom: 32,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: espaco.x6,
  },
  botaoCircular: {
    width: medida.botaoIcone,
    height: medida.botaoIcone,
    borderRadius: raio.r24,
    backgroundColor: tema.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  espacoBotao: {
    width: medida.botaoIcone,
    height: medida.botaoIcone,
  },
  titulo: {
    ...tipo.secao,
    color: tema.tinta,
    flex: 1,
    minWidth: 0,
    textAlign: 'center',
  },
  cardLista: {
    backgroundColor: tema.superficie,
    borderRadius: raio.r28,
    paddingHorizontal: espaco.x4,
    paddingVertical: 4,
    marginBottom: 14,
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
    ...tipo.corpo,
    color: tema.tinta,
  },
  linhaQuantidade: {
    ...tipo.apoio,
    color: tema.tintaFraca,
    marginTop: 2,
  },
  divisor: {
    height: 1,
    backgroundColor: tema.linha,
  },
  estado: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  estadoTexto: {
    ...tipo.corpo,
    color: tema.tintaFraca,
    textAlign: 'center',
  },
  botaoEstado: {
    marginTop: 12,
    minHeight: 40,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: tema.elevada,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotaoEstado: {
    ...tipo.apoioForte,
    color: tema.tinta,
  },
  cardAviso: {
    backgroundColor: tema.info[0],
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardAvisoTexto: {
    ...tipo.apoio,
    flex: 1,
    color: tema.info[1],
  },
}));
