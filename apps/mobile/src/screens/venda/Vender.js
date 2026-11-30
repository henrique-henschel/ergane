import { useEffect, useRef, useState } from 'react';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { espaco, grade, medida, numero, raio, temas, tipo } from '../../../theme';
import { BotaoIcone } from '../../components/TelaV4';
import { Icone } from '../acesso/componentes';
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
        <BotaoIcone nome="back" rotulo="Voltar" onPress={onVoltar} tema={tema} />
        <Text accessibilityRole="header" style={styles.titulo}>Nova venda</Text>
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
              style={[styles.filtro, categoria === id && styles.filtroAtivo]}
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
  const quantidadeTotal = carrinho.reduce((total, item) => total + item.quantidade, 0);
  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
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
        <View style={styles.barraCarrinho}>
          <View style={styles.resumoCarrinho}>
            <Text style={styles.itensCarrinho}>{carrinhoVazio ? 'Carrinho vazio'
              : `${quantidadeTotal} ${quantidadeTotal === 1 ? 'item' : 'itens'}`}</Text>
            <Text maxFontSizeMultiplier={1.3} style={styles.valorCarrinho}>{formatarCentavos(totalCentavos)}</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Revisar venda"
            accessibilityState={{ disabled: carrinhoVazio }}
            style={[styles.botaoRevisar, carrinhoVazio && styles.botaoDesativado]}
            disabled={carrinhoVazio}
            onPress={onRevisarVenda}
          >
            <Text maxFontSizeMultiplier={1.3} style={styles.textoBotaoRevisar}>Revisar</Text>
            <Icone nome="chev" cor={tema.destaqueTexto} />
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: grade.margem,
    paddingTop: espaco.x2,
    paddingBottom: espaco.x4,
  },

  titulo: {
    ...tipo.titulo,
    color: tema.tinta,
    marginTop: espaco.x6,
  },

  subtitulo: {
    ...tipo.apoio,
    color: tema.tintaSuave,
    marginTop: 5,
    marginBottom: 15,
  },

  busca: {
    backgroundColor: tema.superficie,
    borderRadius: raio.r26,
    minHeight: medida.campo,
    paddingHorizontal: espaco.x4,
    ...tipo.corpo,
    marginBottom: espaco.x4,
    color: tema.tinta,
  },

  filtros: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: espaco.x2,
    marginBottom: espaco.x4,
  },

  filtro: { minHeight: medida.chip, justifyContent: 'center', paddingHorizontal: espaco.x4,
    borderRadius: raio.pilula, backgroundColor: tema.superficie },
  filtroAtivo: { backgroundColor: tema.selecao },
  estadoCatalogo: { paddingVertical: espaco.x3 },
  tentarCatalogo: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
  filtroTexto: {
    ...tipo.apoio,
    color: tema.tinta,
  },

  filtroTextoAtivo: {
    ...tipo.apoioForte,
    color: tema.selecaoTexto,
  },

  linhaProdutos: {
    justifyContent: 'space-between',
  },

  cardProduto: {
    width: '48%',
    minHeight: 155,
    borderRadius: raio.r28,
    padding: espaco.x3,
    marginBottom: espaco.x4,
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
    ...tipo.corpoForte,
    color: tema.tinta,
  },

  precoProduto: {
    ...tipo.corpo,
    ...numero,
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
    width: medida.alvoMinimo,
    height: medida.alvoMinimo,
    borderRadius: raio.r14,
    backgroundColor: tema.selecao,
    alignItems: 'center',
    justifyContent: 'center',
  },

  botaoMais: {
    width: medida.alvoMinimo,
    height: medida.alvoMinimo,
    borderRadius: raio.r14,
    backgroundColor: tema.selecao,
    alignItems: 'center',
    justifyContent: 'center',
  },

  botaoDesativado: {
    opacity: 0.35,
  },

  textoBotaoQuantidade: {
    ...tipo.secao,
    color: tema.selecaoTexto,
  },

  numeroQuantidade: {
    ...tipo.corpoForte,
    ...numero,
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
    ...tipo.apoio,
  },

  areaCarrinho: {
    paddingHorizontal: grade.margem,
    paddingVertical: espaco.x2,
    backgroundColor: tema.fundo,
  },
  barraCarrinho: {
    backgroundColor: tema.nome === 'escuro' ? tema.elevada : tema.cta,
    paddingVertical: espaco.x2,
    paddingRight: espaco.x2,
    paddingLeft: espaco.x6,
    borderRadius: raio.pilula,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.x2,
  },
  resumoCarrinho: { flex: 1, minWidth: 0 },
  itensCarrinho: { ...tipo.apoio, color: temas.escuro.tintaSuave },
  valorCarrinho: { ...tipo.secao, ...numero, color: temas.escuro.tinta },
  botaoRevisar: {
    backgroundColor: tema.destaque,
    borderRadius: raio.pilula,
    minHeight: medida.botaoMedio,
    flexDirection: 'row',
    gap: espaco.x1,
    justifyContent: 'center',
    paddingHorizontal: espaco.x4,
    alignItems: 'center',
  },

  textoBotaoRevisar: {
    color: tema.destaqueTexto,
    ...tipo.corpoForte,
  },
}));
