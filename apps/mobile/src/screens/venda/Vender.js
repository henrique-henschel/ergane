import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { guardarCatalogo, listarCatalogoLocal, listarCategoriasLocal } from '../../offline/banco';

import { espaco, grade, medida, numero, raio, temas, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { Esqueleto } from '../../components/Blocos';
import { CardProduto } from '../../components/CardProduto';
import { FileiraChips } from '../../components/Controles';
import { Rebote } from '../../components/Movimento';
import { BotaoIcone, FolhaV4, NotaV4 } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { criarUseEstilos } from '../../hooks/useTema';
import { paraProdutoDaVenda } from '../../services/catalogoVenda';
import { listarCategorias } from '../../services/categorias';
import { listarProdutos } from '../../services/produtos';
import { formatarCentavos, formatarEntradaDinheiro } from '../../utils/dinheiro';
import { estadoEstoque, formatarSaldo, paraProdutoDasTelas } from '../../utils/produtoExibicao';
import { Botao, Campo, Icone } from '../acesso/componentes';

const todasCategorias = { id: 'todas', nome: 'Todos' };

/** Produto da venda + o que o card mostra (categoria e situação do estoque). Não altera o carrinho. */
function paraCard(registro, categorias) {
  const daTela = paraProdutoDasTelas(registro);
  return {
    ...paraProdutoDaVenda(registro),
    categoria: categorias.find(({ id }) => id === daTela.categoriaId)?.nome ?? null,
    estoque: estadoEstoque(daTela.quantidade),
  };
}

function seloDoCard(estoque) {
  if (estoque.tipo === 'semEstoque') return { texto: 'Esgotado', tipo: 'esgotado' };
  if (estoque.tipo === 'baixo') return { texto: `Restam ${formatarSaldo(estoque.saldo)}`, tipo: 'restam' };
  return null;
}

export default function Vender({
  requisitar,
  contaId,
  filtros,
  onAlterarFiltros,
  carrinho,
  totalCentavos,
  onAdicionarProduto,
  onRemoverProduto,
  onAlterarQuantidade,
  onRevisarVenda,
  onVoltar,
  abrirValorAvulso = false,
}) {
  const tema = useTema();
  const styles = useEstilos();
  const reduzir = useMovimentoReduzido();
  const { width } = useWindowDimensions();
  const { bottom, left, right } = useSafeAreaInsets();
  const larguraCard = grade.duasColunas(width - left - right);
  const [categorias, setCategorias] = useState([]);
  const [lista, setLista] = useState({ registros: [], carregando: true });
  const [recarga, setRecarga] = useState(0);
  const [avulso, setAvulso] = useState(abrirValorAvulso);
  const [valorAvulso, setValorAvulso] = useState('');
  const consultaAtual = useRef(null);
  const { nome, categoria } = filtros;

  useEffect(() => {
    let ativa = true;
    listarCategorias(requisitar).then(async (registros) => {
      if (ativa) setCategorias(registros);
      await guardarCatalogo(contaId, [], registros).catch(() => {});
    }).catch(async () => {
      const registros = await listarCategoriasLocal(contaId).catch(() => []);
      if (ativa) setCategorias(registros);
    });
    return () => { ativa = false; };
  }, [requisitar, recarga, contaId]);

  useEffect(() => {
    const consulta = { filtros: { nome, categoria }, carregando: true };
    consultaAtual.current = consulta;
    setLista((atual) => ({ registros: [], carregando: true, totalRegistros: atual.totalRegistros }));
    const atraso = setTimeout(async () => {
      try {
        const pagina = await listarProdutos(requisitar, consulta.filtros);
        guardarCatalogo(contaId, pagina.registros, categorias).catch(() => {});
        if (consultaAtual.current === consulta) {
          setLista({
            registros: pagina.registros,
            pagina: pagina.pagina,
            totalPaginas: pagina.totalPaginas,
            totalRegistros: pagina.totalRegistros,
          });
        }
        if (!nome && !categoria) {
          for (let indice = 1; indice < Math.min(pagina.totalPaginas, 21); indice += 1) {
            const extra = await listarProdutos(requisitar, {}, indice);
            await guardarCatalogo(contaId, extra.registros, categorias).catch(() => {});
          }
        }
      } catch {
        if (consultaAtual.current === consulta) {
          const locais = await listarCatalogoLocal(contaId).catch(() => []);
          const filtrados = locais.filter((produto) =>
            (!nome || produto.nome?.toLocaleLowerCase('pt-BR').includes(nome.toLocaleLowerCase('pt-BR')))
            && (!categoria || produto.categoriaId === categoria));
          if (filtrados.length) {
            setLista({ registros: filtrados, pagina: 0, totalPaginas: 1, totalRegistros: filtrados.length, offline: true });
          } else setLista({ registros: [], erro: 'Não foi possível carregar o catálogo.' });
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
          const ids = new Set(atual.registros.map((registro) => registro.id));
          return {
            ...atual,
            registros: [...atual.registros, ...pagina.registros.filter((registro) => !ids.has(registro.id))],
            pagina: pagina.pagina,
            totalPaginas: pagina.totalPaginas,
            carregandoMais: false,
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

  const produtos = useMemo(() => lista.registros.map((registro) => paraCard(registro, categorias)), [lista.registros, categorias]);
  const quantidades = new Map(carrinho.map(({ produto, quantidade }) => [produto.id, quantidade]));

  function diminuirQuantidade(produto) {
    const quantidade = quantidades.get(produto.id) ?? 0;
    if (quantidade === 1) onRemoverProduto(produto);
    if (quantidade > 1) onAlterarQuantidade(produto.id, quantidade - 1);
  }

  function renderizarCabecalho() {
    return (
      <View style={styles.cabecalhoLista}>
        <View style={styles.topo}>
          <BotaoIcone nome="back" rotulo="Voltar" onPress={onVoltar} tema={tema} />
          <Tocavel accessibilityRole="button" haptico onPress={() => setAvulso(true)}
            style={[styles.pilula, { backgroundColor: tema.superficie }]}>
            <Icone nome="plus" cor={tema.tinta} tamanho={medida.icone.pequeno} traco={medida.traco.botao} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[tipo.apoioForte, { color: tema.tinta }]}>Valor avulso</Text>
          </Tocavel>
        </View>
        <Text accessibilityRole="header" style={[tipo.titulo, styles.titulo, { color: tema.tinta }]}>Nova venda</Text>
        {lista.offline ? <NotaV4 tema={tema} cor={tema.atencao} icone="cloudoff">
          Catálogo salvo neste aparelho. Preços e estoque podem ter mudado no servidor.
        </NotaV4> : null}
        <View style={[styles.busca, { backgroundColor: tema.superficie }]}>
          <Icone nome="search" cor={tema.tintaFraca} tamanho={medida.icone.botao} />
          <TextInput
            style={[tipo.corpo, styles.buscaInput, { color: tema.tinta }]}
            placeholder={lista.totalRegistros ? `Buscar entre ${lista.totalRegistros} produtos` : 'Buscar produto'}
            placeholderTextColor={tema.placeholder}
            accessibilityLabel="Buscar produto"
            returnKeyType="search"
            value={nome}
            onChangeText={(valor) => onAlterarFiltros({ nome: valor })}
          />
          {nome ? (
            <Tocavel accessibilityRole="button" accessibilityLabel="Limpar busca" style={styles.limpar}
              onPress={() => onAlterarFiltros({ nome: '' })}>
              <Icone nome="close" cor={tema.tintaFraca} tamanho={medida.icone.pequeno} />
            </Tocavel>
          ) : null}
        </View>
        <View style={styles.chips}>
          <FileiraChips rotulo="Categoria" valor={categoria} onChange={(id) => onAlterarFiltros({ categoria: id })}
            opcoes={[todasCategorias, ...categorias].map(({ id, nome: rotulo }) => ({ id, rotulo }))} />
        </View>
        <Text style={[tipo.apoio, styles.legenda, { color: tema.tintaFraca }]}>Em ordem alfabética</Text>
      </View>
    );
  }

  function renderizarProduto({ item: produto }) {
    const quantidade = quantidades.get(produto.id) ?? 0;
    return (
      <CardProduto
        produto={produto}
        largura={larguraCard}
        quantidade={quantidade}
        selo={seloDoCard(produto.estoque)}
        onAdicionar={() => onAdicionarProduto(produto)}
        onMais={() => onAdicionarProduto(produto)}
        onMenos={() => diminuirQuantidade(produto)}
      />
    );
  }

  function renderizarListaVazia() {
    if (lista.carregando) {
      return (
        <View style={styles.esqueletos}>
          {[0, 1].map((linha) => (
            <View key={linha} style={styles.linhaProdutos}>
              <Esqueleto largura={larguraCard} altura={larguraCard + medida.cardProduto.nomeAltura + espaco.x10} />
              <Esqueleto largura={larguraCard} altura={larguraCard + medida.cardProduto.nomeAltura + espaco.x10} />
            </View>
          ))}
        </View>
      );
    }
    if (lista.erro) return null;
    return <NotaV4 tema={tema} icone="search">Nenhum produto encontrado.</NotaV4>;
  }

  function renderizarRodapeLista() {
    if (lista.carregandoMais) return <Esqueleto altura={medida.linha} />;
    if (!lista.erro) return null;
    return (
      <View style={styles.erro}>
        <NotaV4 tema={tema} cor={tema.erro} icone="alert">{lista.erro}</NotaV4>
        <Botao variante="secundario" tamanho="medio" icone="sync"
          onPress={temMais ? carregarMais : () => setRecarga((atual) => atual + 1)}>Tentar de novo</Botao>
      </View>
    );
  }

  const carrinhoVazio = carrinho.length === 0;
  const quantidadeTotal = carrinho.reduce((total, item) => total + item.quantidade, 0);
  const fundoBarra = tema.nome === 'escuro' ? tema.elevada : tema.cta;

  return (
    <View style={styles.container}>
      <FlatList
        data={produtos}
        keyExtractor={(item) => item.id}
        renderItem={renderizarProduto}
        numColumns={2}
        columnWrapperStyle={styles.linhaProdutos}
        contentContainerStyle={[styles.conteudo, {
          paddingBottom: Math.max(bottom, espaco.x6) + (carrinhoVazio ? 0 : medida.botao + espaco.x10),
        }]}
        ListHeaderComponent={renderizarCabecalho()}
        ListEmptyComponent={renderizarListaVazia}
        ListFooterComponent={renderizarRodapeLista()}
        onEndReached={lista.erro ? undefined : carregarMais}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />

      {!carrinhoVazio && (
        <Animated.View
          entering={reduzir ? undefined : SlideInDown.springify().damping(18)}
          exiting={reduzir ? undefined : SlideOutDown.duration(200)}
          style={[styles.barraCarrinho, { backgroundColor: fundoBarra, bottom: Math.max(bottom, espaco.x4) }]}
        >
          <View style={styles.resumoCarrinho} accessible accessibilityLabel={`${quantidadeTotal} ${quantidadeTotal === 1 ? 'item' : 'itens'}, total ${formatarCentavos(totalCentavos)}`}>
            <Text style={[tipo.apoio, { color: temas.escuro.tintaSuave }]}>
              {`${quantidadeTotal} ${quantidadeTotal === 1 ? 'item' : 'itens'}`}
            </Text>
            <Rebote chave={totalCentavos}>
              <Text maxFontSizeMultiplier={1.3} style={[tipo.secao, numero, { color: temas.escuro.tinta }]}>
                {formatarCentavos(totalCentavos)}
              </Text>
            </Rebote>
          </View>
          <Tocavel accessibilityRole="button" accessibilityLabel="Revisar venda" haptico onPress={onRevisarVenda}
            style={[styles.botaoRevisar, { backgroundColor: tema.destaque }]}>
            <Text maxFontSizeMultiplier={1.3} style={[tipo.corpoForte, { color: tema.destaqueTexto }]}>Revisar</Text>
            <Icone nome="arrow" cor={tema.destaqueTexto} tamanho={medida.icone.botao} traco={medida.traco.botao} />
          </Tocavel>
        </Animated.View>
      )}

      <FolhaV4
        visivel={avulso}
        onFechar={() => setAvulso(false)}
        titulo="Valor avulso"
        subtitulo="Para vender sem escolher produtos do catálogo."
        rodape={<Botao desabilitado icone="plus">Adicionar à venda</Botao>}
      >
        <Campo rotulo="Valor" prefixo="R$" keyboardType="number-pad" placeholder="0,00" value={valorAvulso}
          onChangeText={(texto) => setValorAvulso(formatarEntradaDinheiro(texto))} />
        <NotaV4 tema={tema} cor={tema.atencao} icone="alert">
          A venda por valor ainda não é aceita pelo serviço: toda venda precisa de pelo menos um produto do catálogo.
        </NotaV4>
      </FolhaV4>
    </View>
  );
}

// Vender.png / EscuroVender.png: grade de 2 colunas, carrinho flutuante (claro: tinta; escuro: elevada).
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: { flex: 1, backgroundColor: tema.fundo },
  conteudo: { paddingHorizontal: grade.margem, gap: grade.gutter },
  cabecalhoLista: { marginBottom: espaco.x0_5 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: medida.cabecalho },
  pilula: {
    minHeight: medida.pilulaPequena, borderRadius: medida.pilulaPequena / 2, paddingHorizontal: medida.pilulaPadding,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x2,
  },
  titulo: { marginTop: espaco.x6 },
  busca: {
    minHeight: medida.campo, borderRadius: raio.r26, paddingHorizontal: espaco.x5, marginTop: espaco.x4,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x3,
  },
  buscaInput: { flex: 1, minWidth: 0, paddingVertical: espaco.x3 },
  limpar: { width: medida.alvoMinimo, height: medida.alvoMinimo, alignItems: 'center', justifyContent: 'center', marginRight: -espaco.x3 },
  chips: { marginTop: espaco.x4 },
  legenda: { marginTop: espaco.x4 },
  linhaProdutos: { gap: grade.gutter },
  esqueletos: { gap: grade.gutter },
  erro: { gap: espaco.x3, marginTop: espaco.x4 },
  barraCarrinho: {
    position: 'absolute', left: grade.margem, right: grade.margem, minHeight: medida.nav.altura + espaco.x2,
    borderRadius: (medida.nav.altura + espaco.x2) / 2, paddingLeft: espaco.x6, paddingRight: espaco.x2,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x2,
  },
  resumoCarrinho: { flex: 1, minWidth: 0 },
  botaoRevisar: {
    minHeight: medida.botaoMedio, borderRadius: medida.botaoMedio / 2, paddingHorizontal: espaco.x5,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x2,
  },
}));
