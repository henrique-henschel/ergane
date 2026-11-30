import { useEffect, useRef, useState } from 'react';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {
  ActivityIndicator,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import Header from '../../components/Header';
import { espaco, medida, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { criarUseEstilos } from '../../hooks/useTema';
import { listarCategorias } from '../../services/categorias';
import { listarProdutos } from '../../services/produtos';
import { paraProdutoDaVenda } from '../../services/catalogoVenda';
import { formatarCentavos } from '../../utils/dinheiro';
import { sugerirIcone } from '../../utils/iconeProduto';

const todasCategorias = { id: 'todas', nome: 'Todos' };

export default function Vender({
  requisitar,
  filtros,
  onAlterarFiltros,
  carrinho,
  totalCentavos,
  onAdicionarProduto,
  onRemoverProduto,
  onAlterarQuantidade,
  onRevisarVenda,
  onVoltar,
}) {
  const tema = useTema();
  const styles = useEstilos();
  const [categorias, setCategorias] = useState([]);
  const [lista, setLista] = useState({ produtos: [], carregando: true });
  const [recarga, setRecarga] = useState(0);
  const consultaAtual = useRef(null);
  const { nome, categoria } = filtros;

  useEffect(() => {
    let ativa = true;
    listarCategorias(requisitar).then((registros) => {
      if (ativa) setCategorias(registros);
    }).catch(() => {});
    return () => { ativa = false; };
  }, [requisitar, recarga]);

  useEffect(() => {
    const consulta = { filtros: { nome, categoria }, carregando: true };
    consultaAtual.current = consulta;
    setLista({ produtos: [], carregando: true });
    const atraso = setTimeout(async () => {
      try {
        const pagina = await listarProdutos(requisitar, consulta.filtros);
        if (consultaAtual.current === consulta) {
          setLista({
            produtos: pagina.registros.map(paraProdutoDaVenda),
            pagina: pagina.pagina,
            totalPaginas: pagina.totalPaginas,
          });
        }
      } catch {
        if (consultaAtual.current === consulta) {
          setLista({ produtos: [], erro: 'Não foi possível carregar o catálogo.' });
        }
      } finally {
        consulta.carregando = false;
      }
    }, nome ? 250 : 0);
    return () => {
      clearTimeout(atraso);
      consultaAtual.current = null;
    };
  }, [requisitar, nome, categoria, recarga]);

  const temMais = lista.pagina + 1 < lista.totalPaginas;

  async function carregarMais() {
    const consulta = consultaAtual.current;
    if (!temMais || !consulta || consulta.carregando) return;
    consulta.carregando = true;
    setLista((atual) => ({ ...atual, carregandoMais: true, erro: null }));
    try {
      const pagina = await listarProdutos(requisitar, consulta.filtros, lista.pagina + 1);
      if (consultaAtual.current === consulta) {
        setLista((atual) => {
          const ids = new Set(atual.produtos.map((produto) => produto.id));
          const novos = pagina.registros.map(paraProdutoDaVenda).filter((produto) => !ids.has(produto.id));
          return {
            produtos: [...atual.produtos, ...novos],
            pagina: pagina.pagina,
            totalPaginas: pagina.totalPaginas,
          };
        });
      }
    } catch {
      if (consultaAtual.current === consulta) {
        setLista((atual) => ({ ...atual, carregandoMais: false, erro: 'Não foi possível carregar mais produtos.' }));
      }
    } finally {
      consulta.carregando = false;
    }
  }

  const quantidades = new Map(carrinho.map(({ produto, quantidade }) => [produto.id, quantidade]));

  function diminuirQuantidade(produto) {
    const quantidade = quantidades.get(produto.id) ?? 0;
    if (quantidade === 1) onRemoverProduto(produto);
    if (quantidade > 1) onAlterarQuantidade(produto.id, quantidade - 1);
  }

  function renderizarCabecalho() {
    return (
      <View>
        <Header onVoltar={onVoltar} modoVoltar />
        <Text style={styles.titulo}>Vender</Text>
        <Text style={styles.subtitulo}>Selecione os produtos e suas quantidades.</Text>
        <TextInput
          style={styles.busca}
          placeholder="⌕  Buscar produto..."
          placeholderTextColor={tema.placeholder}
          accessibilityLabel="Buscar produto"
          value={nome}
          onChangeText={(valor) => onAlterarFiltros({ nome: valor })}
        />
        <View style={styles.filtros}>
          {[todasCategorias, ...categorias].map(({ id, nome: rotulo }) => (
            <TouchableOpacity
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: categoria === id }}
              style={styles.filtro}
              onPress={() => onAlterarFiltros({ categoria: id })}
            >
              <Text style={[styles.filtroTexto, categoria === id && styles.filtroTextoAtivo]}>
                {rotulo}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  function renderizarProduto({ item: produto, index }) {
    const quantidade = quantidades.get(produto.id) ?? 0;
    const semPreco = produto.precoCentavos === null;
    return (
      <View
        style={[
          styles.cardProduto,
          index % 2 === 0 ? styles.cardAmarelo : styles.cardBranco,
          quantidade > 0 && styles.cardAdicionado,
        ]}
      >
        <MaterialCommunityIcons
          name={sugerirIcone(produto.nome).icone}
          size={medida.lead}
          color={tema.link}
          style={styles.iconeProduto}
        />
        <Text style={styles.nomeProduto} numberOfLines={2}>{produto.nome}</Text>
        <Text style={styles.precoProduto}>
          {semPreco ? 'Preço indisponível' : formatarCentavos(produto.precoCentavos)}
        </Text>
        <View style={styles.controleQuantidade}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Diminuir quantidade de ${produto.nome}`}
            accessibilityState={{ disabled: quantidade === 0 }}
            style={[styles.botaoMenos, quantidade === 0 && styles.botaoDesativado]}
            disabled={quantidade === 0}
            onPress={() => diminuirQuantidade(produto)}
          >
            <Text style={styles.textoBotaoQuantidade}>−</Text>
          </TouchableOpacity>
          <Text style={styles.numeroQuantidade}>{quantidade}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Adicionar ${produto.nome}`}
            accessibilityState={{ disabled: semPreco }}
            style={[styles.botaoMais, semPreco && styles.botaoDesativado]}
            disabled={semPreco}
            onPress={() => onAdicionarProduto(produto)}
          >
            <Text style={styles.textoBotaoQuantidade}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function renderizarListaVazia() {
    if (lista.carregando) {
      return <ActivityIndicator accessibilityLabel="Carregando produtos" color={tema.tinta} />;
    }
    if (lista.erro) return null;
    return (
      <View style={styles.mensagemVazia}>
        <Text style={styles.mensagemVaziaTexto}>Nenhum produto encontrado.</Text>
      </View>
    );
  }

  function renderizarRodapeLista() {
    if (lista.carregandoMais) {
      return <ActivityIndicator accessibilityLabel="Carregando mais produtos" color={tema.tinta} />;
    }
    if (!lista.erro) return null;
    return (
      <View style={styles.estadoCatalogo}>
        <Text accessibilityRole="alert" style={[tipo.apoio, { color: tema.textoErro }]}>{lista.erro}</Text>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.tentarCatalogo}
          onPress={temMais ? carregarMais : () => setRecarga((atual) => atual + 1)}
        >
          <Text style={[tipo.apoioForte, { color: tema.link }]}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const carrinhoVazio = carrinho.length === 0;
  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={lista.produtos}
        keyExtractor={(item) => item.id}
        renderItem={renderizarProduto}
        numColumns={2}
        columnWrapperStyle={styles.linhaProdutos}
        contentContainerStyle={styles.conteudo}
        ListHeaderComponent={renderizarCabecalho()}
        ListEmptyComponent={renderizarListaVazia}
        ListFooterComponent={renderizarRodapeLista()}
        onEndReached={lista.erro ? undefined : carregarMais}
        keyboardShouldPersistTaps="handled"
      />

      <View style={styles.areaCarrinho}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled: carrinhoVazio }}
          style={[styles.botaoRevisar, carrinhoVazio && styles.botaoDesativado]}
          disabled={carrinhoVazio}
          onPress={onRevisarVenda}
        >
          <Text style={styles.textoBotaoRevisar}>
            {carrinhoVazio ? 'Ver carrinho - vazio' : `Revisar · ${formatarCentavos(totalCentavos)}`}
          </Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

// Cores do V4 (Vender.png): cards em superfície, selecionado com borda tinta, stepper em "seleção", CTA do tema.
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tema.fundo,
  },

  conteudo: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 15,
  },

  titulo: {
    fontSize: 25,
    fontWeight: '600',
    color: tema.tinta,
  },

  subtitulo: {
    fontSize: 13,
    color: tema.tintaSuave,
    marginTop: 5,
    marginBottom: 15,
  },

  busca: {
    backgroundColor: tema.superficie,
    borderRadius: 16,
    height: 48,
    paddingHorizontal: 15,
    fontSize: 14,
    marginBottom: 18,
    color: tema.tinta,
  },

  filtros: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: 15,
    marginBottom: 18,
    paddingHorizontal: 5,
  },

  filtro: { minHeight: medida.alvoMinimo, justifyContent: 'center' },
  estadoCatalogo: { paddingVertical: espaco.x3 },
  tentarCatalogo: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
  filtroTexto: {
    fontSize: 12,
    color: tema.tinta,
  },

  filtroTextoAtivo: {
    fontWeight: '700',
    textDecorationLine: 'underline',
  },

  linhaProdutos: {
    justifyContent: 'space-between',
  },

  cardProduto: {
    width: '48%',
    minHeight: 155,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    justifyContent: 'space-between',
  },

  cardAmarelo: {
    backgroundColor: tema.superficie,
  },

  cardBranco: {
    backgroundColor: tema.superficie,
  },

  cardAdicionado: {
    borderWidth: 1.5,
    borderColor: tema.tinta,
  },


  iconeProduto: {
    alignSelf: 'center',
    marginBottom: 8,
  },

  nomeProduto: {
    fontSize: 13,
    fontWeight: '600',
    color: tema.tinta,
  },

  precoProduto: {
    fontSize: 12,
    color: tema.tintaSuave,
    marginTop: 5,
  },

  controleQuantidade: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },

  botaoMenos: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: tema.selecao,
    alignItems: 'center',
    justifyContent: 'center',
  },

  botaoMais: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: tema.selecao,
    alignItems: 'center',
    justifyContent: 'center',
  },

  botaoDesativado: {
    opacity: 0.35,
  },

  textoBotaoQuantidade: {
    fontSize: 21,
    fontWeight: '600',
    color: tema.selecaoTexto,
  },

  numeroQuantidade: {
    fontSize: 16,
    fontWeight: '600',
    color: tema.tinta,
  },


  mensagemVazia: {
    backgroundColor: tema.superficie,
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
  },

  mensagemVaziaTexto: {
    color: tema.tintaSuave,
    fontSize: 13,
  },

  areaCarrinho: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: tema.fundo,
  },

  botaoRevisar: {
    backgroundColor: tema.cta,
    borderRadius: 13,
    paddingVertical: 13,
    alignItems: 'center',
  },

  textoBotaoRevisar: {
    color: tema.ctaTexto,
    fontSize: 13,
    fontWeight: '600',
  },
}));
