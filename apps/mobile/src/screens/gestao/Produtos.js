import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SELOS, espaco, grade, medida, numero, raio, tipo } from '../../../theme';
import BarraNavegacao from '../../components/BarraNavegacao';
import { useSessao } from '../../auth/ProvedorSessao';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { listarCategorias } from '../../services/categorias';
import { listarProdutos } from '../../services/produtos';
import { FILTROS_PRODUTOS_INICIAIS, filtrosProdutosAtivos } from '../../utils/filtrosProdutos';
import { estadoEstoque, paraProdutoDasTelas } from '../../utils/produtoExibicao';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';
import { Icone } from '../acesso/componentes';

// UC04: filtro pela situação da quantidade (D03 pendente: só descreve o estado registrado)
const OPCOES_ESTOQUE = [
  { valor: null, rotulo: 'Todos' },
  { valor: 'COM_SALDO', rotulo: 'Com saldo' },
  { valor: 'SEM_SALDO', rotulo: 'Sem estoque' },
  { valor: 'SALDO_DESCONHECIDO', rotulo: 'Saldo desconhecido' },
  { valor: 'SEM_ACOMPANHAMENTO', rotulo: 'Sem controle' },
];

const ESPERA_BUSCA_MS = 300;

// Tipo do desenho → paleta da categoria em tema.categoria (tokens.md · "Categorias de produto")
const ESTILO_ICONE_POR_TIPO = {
  pastel: 'salgados',
  coxinha: 'salgados',
  talheres: 'salgados',
  bebida: 'bebidas',
  doce: 'doces',
};

function obterTipoIcone(produto) {
  const nome = (produto?.nome || '').toLowerCase();
  const categoria = (produto?.categoria || '').toLowerCase();

  if (nome.includes('pastel') || nome.includes('esfirra')) {
    return 'pastel';
  }
  if (nome.includes('coxinha') || nome.includes('kibe')) {
    return 'coxinha';
  }
  if (
    categoria.includes('bebida') ||
    categoria.includes('suco') ||
    nome.includes('água') ||
    nome.includes('suco') ||
    nome.includes('refrigerante') ||
    nome.includes('caldo')
  ) {
    return 'bebida';
  }
  if (categoria.includes('doce')) {
    return 'doce';
  }
  return 'talheres';
}

function IconeMais({ cor, tamanho = 12 }) {
  return (
    <View style={{ width: tamanho, height: tamanho, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: tamanho, height: 1.8, borderRadius: 1, backgroundColor: cor }} />
      <View style={{ position: 'absolute', width: 1.8, height: tamanho, borderRadius: 1, backgroundColor: cor }} />
    </View>
  );
}

function IconeEtiqueta({ cor }) {
  return (
    <View style={{ width: 16, height: 16, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 11,
          height: 8,
          borderWidth: 1.5,
          borderColor: cor,
          borderRadius: 2.5,
          borderTopLeftRadius: 5,
          borderBottomLeftRadius: 5,
          transform: [{ rotate: '45deg' }],
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingLeft: 1.5,
        }}
      >
        <View style={{ width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: cor }} />
      </View>
    </View>
  );
}

function IconeLupa({ cor }) {
  return (
    <View style={{ width: 16, height: 16, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 11,
          height: 11,
          borderRadius: 5.5,
          borderWidth: 1.6,
          borderColor: cor,
          position: 'absolute',
          top: 1,
          left: 1,
        }}
      />
      <View
        style={{
          width: 5.5,
          height: 1.7,
          borderRadius: 1,
          backgroundColor: cor,
          position: 'absolute',
          bottom: 2,
          right: 1,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
}

function IconePastel({ cor }) {
  return (
    <View style={{ width: 20, height: 16, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 18,
          height: 10,
          borderTopLeftRadius: 10,
          borderTopRightRadius: 10,
          borderBottomLeftRadius: 2,
          borderBottomRightRadius: 2,
          borderWidth: 1.7,
          borderColor: cor,
        }}
      />
      <View style={{ flexDirection: 'row', gap: 2.5, marginTop: -1 }}>
        <View style={{ width: 1.8, height: 2.5, backgroundColor: cor, borderRadius: 1 }} />
        <View style={{ width: 1.8, height: 2.5, backgroundColor: cor, borderRadius: 1 }} />
        <View style={{ width: 1.8, height: 2.5, backgroundColor: cor, borderRadius: 1 }} />
        <View style={{ width: 1.8, height: 2.5, backgroundColor: cor, borderRadius: 1 }} />
      </View>
    </View>
  );
}

function IconeCoxinha({ cor }) {
  return (
    <View style={{ width: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 12,
          height: 12,
          borderTopLeftRadius: 1,
          borderTopRightRadius: 7,
          borderBottomLeftRadius: 7,
          borderBottomRightRadius: 7,
          borderWidth: 1.7,
          borderColor: cor,
          transform: [{ rotate: '45deg' }],
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: cor }} />
      </View>
    </View>
  );
}

function IconeTalheres({ cor }) {
  return (
    <View style={{ width: 18, height: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 1.4 }}>
          <View style={{ width: 1.4, height: 5, backgroundColor: cor, borderRadius: 1 }} />
          <View style={{ width: 1.4, height: 5, backgroundColor: cor, borderRadius: 1 }} />
          <View style={{ width: 1.4, height: 5, backgroundColor: cor, borderRadius: 1 }} />
        </View>
        <View style={{ width: 4.5, height: 1.6, backgroundColor: cor, borderRadius: 1 }} />
        <View style={{ width: 1.7, height: 7.5, backgroundColor: cor, borderRadius: 1 }} />
      </View>
      <View style={{ alignItems: 'center' }}>
        <View
          style={{
            width: 3.5,
            height: 7,
            backgroundColor: cor,
            borderTopLeftRadius: 3,
            borderTopRightRadius: 1,
          }}
        />
        <View style={{ width: 1.7, height: 7, backgroundColor: cor, borderRadius: 1 }} />
      </View>
    </View>
  );
}

function IconeBebida({ cor }) {
  return (
    <View style={{ width: 18, height: 20, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View
        style={{
          width: 1.6,
          height: 6,
          backgroundColor: cor,
          position: 'absolute',
          top: 1,
          right: 5,
          transform: [{ rotate: '18deg' }],
        }}
      />
      <View style={{ width: 13, height: 1.8, backgroundColor: cor, borderRadius: 1, marginBottom: 1 }} />
      <View
        style={{
          width: 10,
          height: 11,
          borderWidth: 1.6,
          borderColor: cor,
          borderBottomLeftRadius: 2.5,
          borderBottomRightRadius: 2.5,
        }}
      />
    </View>
  );
}

function IconeDoce({ cor }) {
  return (
    <View style={{ width: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 11,
          height: 11,
          borderRadius: 5.5,
          borderWidth: 1.7,
          borderColor: cor,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 3.5, height: 3.5, borderRadius: 1.75, backgroundColor: cor }} />
      </View>
    </View>
  );
}

function IconeProduto({ tipo }) {
  const tema = useTema();
  const styles = useEstilos();
  const [fundo, cor] = tema.categoria[ESTILO_ICONE_POR_TIPO[tipo] || ESTILO_ICONE_POR_TIPO.pastel];
  const paleta = { fundo, cor };

  return (
    <View style={[styles.iconeProdutoBox, { backgroundColor: paleta.fundo }]}>
      {tipo === 'pastel' && <IconePastel cor={paleta.cor} />}
      {tipo === 'coxinha' && <IconeCoxinha cor={paleta.cor} />}
      {tipo === 'talheres' && <IconeTalheres cor={paleta.cor} />}
      {tipo === 'bebida' && <IconeBebida cor={paleta.cor} />}
      {tipo === 'doce' && <IconeDoce cor={paleta.cor} />}
    </View>
  );
}

function IconeVoltar({ cor }) {
  return (
    <View
      style={{
        width: 9,
        height: 9,
        borderLeftWidth: 2,
        borderBottomWidth: 2,
        borderColor: cor,
        transform: [{ rotate: '45deg' }],
        marginLeft: 3,
      }}
    />
  );
}

// UC04: estado vazio do catálogo (negócio ainda sem produtos), conforme o protótipo
function CatalogoVazio({ onVoltar, onCadastrar, atualizacao }) {
  const { bottom } = useSafeAreaInsets();
  const tema = useTema();
  const styles = useEstilos();
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.vazioConteudo, { paddingBottom: Math.max(bottom, espaco.x6) }]}
        showsVerticalScrollIndicator={false} refreshControl={atualizacao}>
        <View style={styles.vazioTopo}>
          {onVoltar ? (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.vazioBotaoVoltar}
              onPress={onVoltar}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <IconeVoltar cor={tema.tinta} />
            </TouchableOpacity>
          ) : (
            <View style={styles.vazioBotaoEspaco} />
          )}
          <Text
            accessibilityRole="header"
            style={styles.vazioTituloTopo}
          >
            Produtos
          </Text>
          <View style={styles.vazioBotaoEspaco} />
        </View>

        <View style={styles.vazioIlustracao} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.vazioCartao, styles.vazioCartaoEsquerda]}>
            <View style={{ transform: [{ scale: 1.8 }] }}>
              <IconeBebida cor={tema.categoria.bebidas[1]} />
            </View>
          </View>
          <View style={[styles.vazioCartao, styles.vazioCartaoDireita]}>
            <View style={{ transform: [{ scale: 1.8 }] }}>
              <IconeDoce cor={tema.categoria.doces[1]} />
            </View>
          </View>
          <View style={[styles.vazioCartao, styles.vazioCartaoCentro]}>
            <View style={{ transform: [{ scale: 2.3 }] }}>
              <IconePastel cor={tema.categoria.salgados[1]} />
            </View>
          </View>
        </View>

        <Text style={styles.vazioTitulo}>
          Seu catálogo começa aqui
        </Text>
        <Text style={styles.vazioTexto}>
          Cadastre o que você vende para registrar vendas com um toque e acompanhar o estoque.
        </Text>

        <View style={styles.vazioEspacador} />

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.vazioBotaoCadastrar}
          onPress={onCadastrar}
          accessibilityRole="button"
        >
          <IconeMais cor={tema.ctaIcone} tamanho={12} />
          <Text style={styles.vazioTextoCadastrar}>
            Cadastrar primeiro produto
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

export default function Produtos({
  filtros = FILTROS_PRODUTOS_INICIAIS,
  onAlterarFiltros,
  onSelecionarProduto,
  onNovoProduto,
  onAbrirCategorias,
  onVoltarVazio,
}) {
  const { requisitar } = useSessao();
  const tema = useTema();
  const styles = useEstilos();

  const { bottom } = useSafeAreaInsets();
  const [busca, setBusca] = useState(filtros.nome);
  const [selecionandoEstoque, definirSelecionandoEstoque] = useState(false);
  const [categorias, setCategorias] = useState([]);
  const [tentativa, setTentativa] = useState(0);
  const [atualizando, setAtualizando] = useState(false);
  const consultaAtual = useRef(null);
  const [lista, setLista] = useState({
    estado: 'carregando',
    produtos: [],
    pagina: 0,
    totalPaginas: 0,
    totalRegistros: 0,
    erro: null,
  });
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [erroMais, setErroMais] = useState(null);


  // O App mescla com os filtros atuais (evita sobrescrever uma mudança feita durante a espera da busca)
  function alterarFiltros(novos) {
    onAlterarFiltros?.(novos);
  }

  // Categorias reais do negócio para os chips; se falhar, ficam só Todos e Sem categoria
  useEffect(() => {
    let ativa = true;
    listarCategorias(requisitar)
      .then((resposta) => {
        if (!ativa) return;
        const lista = resposta || [];
        setCategorias(lista);
        // Filtro guardado numa categoria que não existe mais (ex.: excluída) volta para Todos
        const categoriaFiltrada = filtros.categoria;
        if (categoriaFiltrada !== 'todas' && categoriaFiltrada !== 'sem'
          && !lista.some((categoria) => categoria.id === categoriaFiltrada)) {
          alterarFiltros({ categoria: 'todas' });
        }
      })
      .catch(() => {});
    return () => {
      ativa = false;
    };
  }, [requisitar]); // eslint-disable-line react-hooks/exhaustive-deps

  // A busca vai para o servidor só depois de uma pausa na digitação
  useEffect(() => {
    if (busca === filtros.nome) return undefined;
    const espera = setTimeout(() => alterarFiltros({ nome: busca }), ESPERA_BUSCA_MS);
    return () => clearTimeout(espera);
  }, [busca]); // eslint-disable-line react-hooks/exhaustive-deps

  function nomeDaCategoria(categoriaId) {
    return categorias.find((categoria) => categoria.id === categoriaId)?.nome ?? null;
  }

  // Primeira página sempre que os filtros mudam; falha mantém os filtros e permite repetir
  useEffect(() => {
    const consulta = { paginando: false };
    consultaAtual.current = consulta;
    setLista((atual) => ({ ...atual, estado: 'carregando', erro: null }));
    setCarregandoMais(false);
    setErroMais(null);
    listarProdutos(requisitar, filtros, 0)
      .then((pagina) => {
        if (consultaAtual.current !== consulta) return;
        setLista({
          estado: 'pronto',
          produtos: pagina.registros,
          pagina: pagina.pagina,
          totalPaginas: pagina.totalPaginas,
          totalRegistros: pagina.totalRegistros,
          erro: null,
        });
      })
      .catch((erro) => {
        if (consultaAtual.current === consulta) {
          setLista((atual) => ({ ...atual, estado: 'erro', erro: erro.message }));
        }
      })
      .finally(() => {
        if (consultaAtual.current === consulta) setAtualizando(false);
      });
    return () => {
      consultaAtual.current = null;
    };
  }, [filtros, requisitar, tentativa]);

  async function carregarMais() {
    const consulta = consultaAtual.current;
    if (!consulta || consulta.paginando || lista.estado !== 'pronto' || atualizando) return;
    consulta.paginando = true;
    setCarregandoMais(true);
    setErroMais(null);
    try {
      const pagina = await listarProdutos(requisitar, filtros, lista.pagina + 1);
      if (consultaAtual.current !== consulta) return;
      setLista((atual) => ({
        ...atual,
        produtos: [...atual.produtos, ...pagina.registros],
        pagina: pagina.pagina,
        totalPaginas: pagina.totalPaginas,
        totalRegistros: pagina.totalRegistros,
      }));
    } catch (erro) {
      if (consultaAtual.current === consulta) setErroMais(erro.message);
    } finally {
      consulta.paginando = false;
      if (consultaAtual.current === consulta) setCarregandoMais(false);
    }
  }

  function limparFiltros() {
    setBusca('');
    alterarFiltros({ ...FILTROS_PRODUTOS_INICIAIS, ordem: filtros.ordem });
  }

  function alternarOrdenacao() {
    alterarFiltros({ ordem: filtros.ordem === 'za' ? 'az' : 'za' });
  }

  function alternarEstoque() {
    const indice = OPCOES_ESTOQUE.findIndex((opcao) => opcao.valor === (filtros.situacaoQuantidade || null));
    alterarFiltros({ situacaoQuantidade: OPCOES_ESTOQUE[(indice + 1) % OPCOES_ESTOQUE.length].valor });
  }

  const atualizacao = (
    <RefreshControl
      refreshing={atualizando}
      colors={[tema.tinta]}
      tintColor={tema.tinta}
      onRefresh={() => {
        if (lista.estado === 'carregando' || atualizando) return;
        setAtualizando(true);
        setTentativa((atual) => atual + 1);
      }}
    />
  );
  const catalogoVazio =
    (lista.estado === 'pronto' || atualizando) && lista.totalRegistros === 0 && !filtrosProdutosAtivos(filtros) && !busca.trim();

  if (catalogoVazio) {
    return (
      <CatalogoVazio
        atualizacao={atualizacao}
        onVoltar={onVoltarVazio}
        onCadastrar={onNovoProduto}
      />
    );
  }

  const chips = [
    { id: 'todas', rotulo: 'Todos' },
    ...categorias.map((categoria) => ({ id: categoria.id, rotulo: categoria.nome })),
    { id: 'sem', rotulo: 'Sem categoria' },
  ];
  const rotuloOrdenacao = filtros.ordem === 'za' ? 'Ordenar: Z–A' : 'Ordenar: A–Z';
  const rotuloEstoque =
    OPCOES_ESTOQUE.find((opcao) => opcao.valor === (filtros.situacaoQuantidade || null))?.rotulo || 'Todos';
  const produtos = lista.produtos.map((produto) =>
    paraProdutoDasTelas(produto, nomeDaCategoria(produto.categoriaId))
  );
  const podeCarregarMais = lista.estado === 'pronto' && lista.pagina + 1 < lista.totalPaginas;

  function renderConteudoLista() {
    if (lista.estado === 'carregando' && !atualizando) {
      return (
        <View style={styles.estadoVazio}>
          <ActivityIndicator color={tema.tinta} accessibilityLabel="Carregando produtos" />
        </View>
      );
    }

    if (lista.estado === 'erro') {
      return (
        <View style={styles.estadoVazio}>
          <Text
            accessibilityLiveRegion="polite"
            style={styles.estadoVazioTexto}
          >
            {lista.erro || 'Não foi possível carregar os produtos.'}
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

    if (produtos.length === 0) {
      return (
        <View style={styles.estadoVazio}>
          <Text style={styles.estadoVazioTexto}>
            Nenhum produto encontrado.
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.botaoEstado}
            onPress={limparFiltros}
            accessibilityRole="button"
          >
            <Text style={styles.textoBotaoEstado}>
              Limpar filtros
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return produtos.map((produto, index) => {
      const preco = paraCentavos(produto.preco);
      const estoque = estadoEstoque(produto.quantidade);
      const ehUltimo = index === produtos.length - 1;
      // Sem a lista de categorias (falha ao carregar), não afirmar "Sem categoria" para quem tem uma
      const nomeCategoria = produto.categoria || (produto.categoriaId ? 'Categoria' : 'Sem categoria');

      return (
        <View key={produto.id}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.linhaProduto}
            onPress={() => onSelecionarProduto?.(produto, selecionandoEstoque)}
            accessibilityRole="button"
          >
            <IconeProduto tipo={obterTipoIcone(produto)} />

            <View style={styles.infoProduto}>
              <Text
                numberOfLines={1}
                style={styles.nomeProduto}
              >
                {produto.nomeExibicao}
              </Text>

              <View style={styles.subinfoLinha}>
                {estoque.tipo === 'baixo' && (
                  <View style={styles.badgeEstoqueBaixo}>
                    <Text
                      numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.textoBadgeEstoqueBaixo}
                    >
                      Estoque baixo
                    </Text>
                  </View>
                )}

                {estoque.tipo === 'semEstoque' && (
                  <View style={styles.badgeSemEstoque}>
                    <Text
                      numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.textoBadgeSemEstoque}
                    >
                      Sem estoque
                    </Text>
                  </View>
                )}

                <Text
                  numberOfLines={1}
                  style={styles.subinfoTexto}
                >
                  {estoque.tipo === 'semEstoque' ? nomeCategoria : `${nomeCategoria} · ${estoque.texto}`}
                </Text>
              </View>
            </View>

            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.precoProduto}>
              {preco === null ? "—" : formatarCentavos(preco)}
            </Text>
          </TouchableOpacity>

          {!ehUltimo && <View style={styles.divisor} />}
        </View>
      );
    });
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.conteudo, { paddingBottom: Math.max(grade.rodapeComNav, bottom + medida.nav.altura + espaco.x8) }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={atualizacao}
      >
        {/* Cabeçalho da tela */}
        <View style={styles.cabecalho}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={styles.titulo}
          >
            Produtos
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.botaoNovoProduto}
            onPress={onNovoProduto}
            accessibilityRole="button"
          >
            <IconeMais cor={tema.ctaTexto} tamanho={11} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.textoBotaoNovoProduto}>
              Novo produto
            </Text>
          </TouchableOpacity>
        </View>

        {/* Ações secundárias; "Ajustar estoque" volta com o UC08 */}
        <View style={styles.acoesLinha}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.botaoAcaoSecundaria}
            onPress={onAbrirCategorias}
            accessibilityRole="button"
          >
            <IconeEtiqueta cor={tema.tinta} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.textoBotaoAcao}>
              Categorias
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.botaoAcaoSecundaria, selecionandoEstoque && { backgroundColor: tema.destaque }]}
            onPress={() => definirSelecionandoEstoque((selecionando) => !selecionando)}
            accessibilityRole="button"
            accessibilityState={{ selected: selecionandoEstoque }}
          >
            <Icone nome="box" tamanho={tipo.selo.lineHeight} cor={selecionandoEstoque ? tema.destaqueTexto : tema.tinta} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3}
              style={[styles.textoBotaoAcao, selecionandoEstoque && { color: tema.destaqueTexto }]}>
              Ajustar estoque
            </Text>
          </TouchableOpacity>
        </View>

        {/* Campo de busca */}
        <View style={styles.buscaContainer}>
          <IconeLupa cor={tema.tintaFraca} />
          <TextInput
            style={styles.buscaInput}
            placeholder="Buscar por nome"
            placeholderTextColor={tema.placeholder}
            value={busca}
            onChangeText={setBusca}
            onSubmitEditing={() => alterarFiltros({ nome: busca })}
            returnKeyType="search"
            maxLength={100}
            accessibilityLabel="Buscar por nome"
          />
        </View>

        {/* Filtros de categoria */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContainer}
          style={styles.chipsScroll}
          keyboardShouldPersistTaps="handled"
        >
          {chips.map((chip) => {
            const ativo = filtros.categoria === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                activeOpacity={0.8}
                style={[styles.chip, ativo && styles.chipAtivo]}
                onPress={() => alterarFiltros({ categoria: chip.id })}
                accessibilityRole="button"
                accessibilityState={{ selected: ativo }}
              >
                <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.chipTexto, ativo && styles.chipTextoAtivo]}>
                  {chip.rotulo}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {selecionandoEstoque && (
          <Text accessibilityLiveRegion="polite" style={styles.instrucaoEstoque}>
            Selecione o produto que deseja ajustar.
          </Text>
        )}
        {/* Contador, estoque e ordenação */}
        <View style={styles.listaCabecalho}>
          <Text style={styles.contadorProdutos}>
            {lista.totalRegistros}{' '}
            {lista.totalRegistros === 1 ? 'produto' : 'produtos'}
          </Text>

          <View style={styles.listaAcoes}>
            <TouchableOpacity activeOpacity={0.7} onPress={alternarEstoque} style={styles.acaoLista} accessibilityRole="button">
              <Text style={styles.ordenarTexto}>
                Estoque: {rotuloEstoque}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity activeOpacity={0.7} onPress={alternarOrdenacao} style={styles.acaoLista} accessibilityRole="button">
              <Text style={styles.ordenarTexto}>
                {rotuloOrdenacao}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Card único com a lista de produtos */}
        <View style={styles.cardLista}>{renderConteudoLista()}</View>

        {podeCarregarMais && (
          <View style={styles.carregarMaisArea}>
            {erroMais ? (
              <Text style={styles.estadoVazioTexto}>
                {erroMais}
              </Text>
            ) : null}
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.botaoEstado}
              onPress={carregarMais}
              disabled={carregandoMais}
              accessibilityRole="button"
              accessibilityState={{ busy: carregandoMais }}
            >
              {carregandoMais ? (
                <ActivityIndicator color={tema.tinta} />
              ) : (
                <Text style={styles.textoBotaoEstado}>
                  {erroMais ? 'Tentar de novo' : 'Carregar mais'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <BarraNavegacao abaAtiva="produtos" aplicarAreaSegura={false} />
    </View>
  );
}

// Cores do V4 (Produtos.png / Vazio.png): superfícies sobre o fundo sem sombra, chip ativo em
// "seleção", selos de estoque de SELOS, barra flutuante com navFundo + sombra.nav (única sombra).
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tema.fundo,
  },
  conteudo: {
    paddingHorizontal: grade.margem,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: espaco.x4,
    gap: espaco.x2,
  },
  titulo: {
    ...tipo.titulo,
    color: tema.tinta,
    flex: 1,
    minWidth: 0,
  },
  botaoNovoProduto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.x2,
    backgroundColor: tema.cta,
    minHeight: medida.botaoMedio,
    paddingHorizontal: espaco.x4,
    borderRadius: raio.pilula,
  },
  textoBotaoNovoProduto: {
    ...tipo.apoioForte,
    color: tema.ctaTexto,
  },
  acoesLinha: {
    flexDirection: 'row',
    gap: grade.gutter,
    marginBottom: espaco.x6,
  },
  botaoAcaoSecundaria: {
    flex: 1,
    minHeight: medida.botaoMedio,
    backgroundColor: tema.superficie,
    borderRadius: raio.pilula,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  textoBotaoAcao: {
    ...tipo.apoioForte,
    color: tema.tinta,
  },
  buscaContainer: {
    height: medida.campo,
    backgroundColor: tema.superficie,
    borderRadius: raio.r26,
    paddingHorizontal: espaco.x5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.x2,
    marginBottom: espaco.x4,
  },
  buscaInput: {
    ...tipo.corpo,
    flex: 1,
    color: tema.tinta,
    paddingVertical: 0,
  },
  chipsScroll: {
    marginBottom: espaco.x6,
    marginHorizontal: -grade.margem,
  },
  chipsContainer: {
    gap: espaco.x2,
    paddingHorizontal: grade.margem,
  },
  chip: {
    backgroundColor: tema.superficie,
    paddingHorizontal: espaco.x4,
    minHeight: medida.chip,
    justifyContent: 'center',
    borderRadius: raio.pilula,
  },
  chipAtivo: {
    backgroundColor: tema.selecao,
  },
  chipTexto: {
    ...tipo.apoioForte,
    color: tema.tinta,
  },
  chipTextoAtivo: {
    ...tipo.apoioForte,
    color: tema.selecaoTexto,
  },
  listaCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: espaco.x3,
    flexWrap: 'wrap',
    gap: espaco.x2,
  },
  contadorProdutos: {
    ...tipo.secao,
    color: tema.tinta,
  },
  instrucaoEstoque: { ...tipo.apoio, color: tema.tintaSuave, marginBottom: espaco.x2 },
  listaAcoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.x3,
    flexWrap: 'wrap',
  },
  acaoLista: { minHeight: medida.alvoMinimo, justifyContent: 'center' },
  ordenarTexto: {
    ...tipo.apoioForte,
    color: tema.tintaSuave,
  },
  cardLista: {
    backgroundColor: tema.superficie,
    borderRadius: raio.r28,
    paddingHorizontal: espaco.x4,
    overflow: 'hidden',
  },
  linhaProduto: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: espaco.x3,
    gap: espaco.x4,
    minHeight: medida.linha,
  },
  iconeProdutoBox: {
    width: medida.botaoIcone,
    height: medida.botaoIcone,
    borderRadius: raio.r14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoProduto: {
    flex: 1,
    minWidth: 0,
  },
  nomeProduto: {
    ...tipo.corpo,
    color: tema.tinta,
  },
  subinfoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: StyleSheet.hairlineWidth,
  },
  badgeEstoqueBaixo: {
    backgroundColor: SELOS['Estoque baixo'][tema.nome].fundo,
    paddingHorizontal: espaco.x2,
    minHeight: medida.selo,
    justifyContent: 'center',
    borderRadius: raio.r12,
  },
  textoBadgeEstoqueBaixo: {
    ...tipo.selo,
    color: SELOS['Estoque baixo'][tema.nome].tinta,
  },
  badgeSemEstoque: {
    backgroundColor: SELOS['Sem estoque'][tema.nome].fundo,
    paddingHorizontal: espaco.x2,
    minHeight: medida.selo,
    justifyContent: 'center',
    borderRadius: raio.r12,
  },
  textoBadgeSemEstoque: {
    ...tipo.selo,
    color: SELOS['Sem estoque'][tema.nome].tinta,
  },
  subinfoTexto: {
    ...tipo.apoio,
    flexShrink: 1,
    color: tema.tintaFraca,
  },
  precoProduto: {
    ...tipo.corpoForte,
    color: tema.tinta,
    ...numero,
    flexShrink: 0,
  },
  divisor: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: tema.linha,
    marginLeft: medida.botaoIcone + espaco.x4,
  },
  estadoVazio: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  estadoVazioTexto: {
    ...tipo.corpo,
    color: tema.tintaFraca,
    textAlign: 'center',
  },
  botaoEstado: {
    marginTop: espaco.x3,
    minHeight: medida.alvoMinimo,
    paddingHorizontal: espaco.x4,
    borderRadius: raio.pilula,
    backgroundColor: tema.elevada,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotaoEstado: {
    ...tipo.apoioForte,
    color: tema.tinta,
  },
  carregarMaisArea: {
    alignItems: 'center',
    marginTop: 14,
  },
  vazioConteudo: {
    flexGrow: 1,
    paddingHorizontal: grade.margem,
  },
  vazioTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vazioBotaoVoltar: {
    width: medida.botaoIcone,
    height: medida.botaoIcone,
    borderRadius: raio.r24,
    backgroundColor: tema.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vazioBotaoEspaco: {
    width: medida.botaoIcone,
    height: medida.botaoIcone,
  },
  vazioTituloTopo: {
    ...tipo.secao,
    color: tema.tinta,
  },
  vazioIlustracao: {
    height: 200,
    marginTop: 36,
    marginBottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vazioCartao: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vazioCartaoEsquerda: {
    backgroundColor: tema.categoria.bebidas[0],
    transform: [{ translateX: -62 }, { translateY: -6 }, { rotate: '-10deg' }],
  },
  vazioCartaoDireita: {
    backgroundColor: tema.categoria.doces[0],
    transform: [{ translateX: 62 }, { translateY: -12 }, { rotate: '10deg' }],
  },
  vazioCartaoCentro: {
    width: 112,
    height: 112,
    borderRadius: 26,
    backgroundColor: tema.categoria.salgados[0],
    transform: [{ translateY: 18 }],
  },
  vazioTitulo: {
    ...tipo.titulo,
    color: tema.tinta,
    textAlign: 'center',
    marginBottom: 10,
  },
  vazioTexto: {
    ...tipo.corpo,
    color: tema.tintaSuave,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  vazioEspacador: {
    flex: 1,
    minHeight: 32,
  },
  vazioBotaoCadastrar: {
    minHeight: medida.botao,
    borderRadius: raio.pilula,
    backgroundColor: tema.cta,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  vazioTextoCadastrar: {
    ...tipo.corpoForte,
    color: tema.ctaTexto,
  },
}));
