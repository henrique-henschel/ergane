import { useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { espaco, grade, medida, raio, sombra, tipo } from '../../../theme';
import { useSessao } from '../../auth/ProvedorSessao';
import BarraNavegacao from '../../components/BarraNavegacao';
import { Esqueleto, TituloSecao } from '../../components/Blocos';
import { FileiraChips } from '../../components/Controles';
import { MidiaProduto } from '../../components/Midia';
import { Entrada } from '../../components/Movimento';
import { CabecalhoV4, CartaoV4, LinhaV4, NotaV4 } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { listarCategorias } from '../../services/categorias';
import { listarProdutos } from '../../services/produtos';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';
import { FILTROS_PRODUTOS_INICIAIS, filtrosProdutosAtivos } from '../../utils/filtrosProdutos';
import { estadoEstoque, paraProdutoDasTelas } from '../../utils/produtoExibicao';
import { Botao, Icone } from '../acesso/componentes';

// UC04: filtro pela situação da quantidade (D03 pendente: só descreve o estado registrado)
const OPCOES_ESTOQUE = [
  { valor: null, rotulo: 'Todos' },
  { valor: 'COM_SALDO', rotulo: 'Com saldo' },
  { valor: 'SEM_SALDO', rotulo: 'Sem estoque' },
  { valor: 'SALDO_DESCONHECIDO', rotulo: 'Saldo desconhecido' },
  { valor: 'SEM_ACOMPANHAMENTO', rotulo: 'Sem controle' },
];

const ESPERA_BUSCA_MS = 300;

/** Pílula pequena (48): ícone 16 + texto `apoioForte`. */
function Pilula({ icone, children, onPress, ativa = false, rotulo }) {
  const tema = useTema();
  const styles = useEstilos();
  const tinta = ativa ? tema.destaqueTexto : tema.tinta;
  return (
    <Tocavel accessibilityRole="button" accessibilityLabel={rotulo} accessibilityState={{ selected: ativa }} haptico
      onPress={onPress} style={[styles.pilula, { backgroundColor: ativa ? tema.destaque : tema.superficie }]}>
      <Icone nome={icone} cor={tinta} tamanho={medida.icone.pequeno} traco={medida.traco.botao} />
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[tipo.apoioForte, { color: tinta }]}>{children}</Text>
    </Tocavel>
  );
}

/** Cartão da ilustração do catálogo vazio (ícone de produto sobre a cor da categoria). */
function CartaoIlustracao({ icone, paleta, central = false, lado }) {
  const tema = useTema();
  const styles = useEstilos();
  const [fundo, tinta] = tema.categoria[paleta];
  const tamanho = central ? medida.ilustracao.central : medida.ilustracao.cartao;
  return (
    <View style={[styles.cartaoIlustracao, {
      width: tamanho, height: tamanho, backgroundColor: fundo,
      transform: central ? [] : [{ translateX: lado * medida.ilustracao.deslocamento },
        { translateY: -espaco.x6 }, { rotate: lado < 0 ? `-${medida.ilustracao.giro}` : medida.ilustracao.giro }],
    }, central && { boxShadow: sombra[tema.nome].nav, zIndex: 1 }]}>
      <Icone nome={icone} cor={tinta} tamanho={tamanho / 2} traco={medida.traco.produto} />
    </View>
  );
}

// UC04: estado vazio do catálogo (negócio ainda sem produtos) — Vazio.png
function CatalogoVazio({ onVoltar, onCadastrar, onVenderPorValor, atualizacao }) {
  const { bottom } = useSafeAreaInsets();
  const tema = useTema();
  const styles = useEstilos();
  return (
    <View style={styles.container}>
      <ScrollView refreshControl={atualizacao} showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.vazioConteudo, { paddingBottom: Math.max(bottom, espaco.x6) }]}>
        <CabecalhoV4 titulo="Produtos" tema={tema} onVoltar={onVoltar} semVoltar={!onVoltar} />
        <Entrada style={styles.ilustracao}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.ilustracao}>
            <CartaoIlustracao icone="suco" paleta="bebidas" lado={-1} />
            <CartaoIlustracao icone="brigadeiro" paleta="doces" lado={1} />
            <CartaoIlustracao icone="pastel" paleta="salgados" central />
          </View>
        </Entrada>
        <Entrada indice={1}>
          <Text accessibilityRole="header" style={[tipo.titulo, styles.centro, { color: tema.tinta }]}>
            Seu catálogo começa aqui
          </Text>
          <Text style={[tipo.corpo, styles.centro, styles.vazioTexto, { color: tema.tintaSuave }]}>
            Cadastre o que você vende para registrar vendas com um toque e acompanhar o estoque.
          </Text>
        </Entrada>
        <View style={styles.espacador} />
        <Entrada indice={2} style={styles.vazioAcoes}>
          <Botao icone="plus" onPress={onCadastrar}>Cadastrar primeiro produto</Botao>
          {onVenderPorValor && <Botao variante="texto" onPress={onVenderPorValor}>Vender sem catálogo, por valor</Botao>}
        </Entrada>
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
  onVenderPorValor,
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
        onVenderPorValor={onVenderPorValor}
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
      return <Esqueleto altura={medida.linha * 5} />;
    }

    if (lista.estado === 'erro') {
      return (
        <View style={styles.estado}>
          <NotaV4 tema={tema} cor={tema.erro} icone="alert">{lista.erro || 'Não foi possível carregar os produtos.'}</NotaV4>
          <Botao variante="secundario" tamanho="medio" icone="sync" onPress={() => setTentativa((atual) => atual + 1)}>
            Tentar de novo
          </Botao>
        </View>
      );
    }

    if (produtos.length === 0) {
      return (
        <View style={styles.estado}>
          <NotaV4 tema={tema} icone="search">Nenhum produto encontrado com esses filtros.</NotaV4>
          <Botao variante="secundario" tamanho="medio" onPress={limparFiltros}>Limpar filtros</Botao>
        </View>
      );
    }

    return (
      <CartaoV4 tema={tema}>
        {produtos.map((produto, index) => {
          const preco = paraCentavos(produto.preco);
          const estoque = estadoEstoque(produto.quantidade);
          // Sem a lista de categorias (falha ao carregar), não afirmar "Sem categoria" para quem tem uma
          const nomeCategoria = produto.categoria || (produto.categoriaId ? 'Categoria' : 'Sem categoria');
          const selo = estoque.tipo === 'baixo' ? 'Estoque baixo' : estoque.tipo === 'semEstoque' ? 'Sem estoque' : null;
          const detalhe = estoque.tipo === 'semEstoque' ? nomeCategoria : `${nomeCategoria} · ${estoque.texto}`;
          return (
            <Entrada key={produto.id} indice={index}>
              <LinhaV4 tema={tema} divisoria={index > 0} rotulo={produto.nomeExibicao} selo={selo} detalhe={detalhe}
                larguraLead={medida.midiaLista}
                lead={<MidiaProduto nome={produto.nomeExibicao} categoria={produto.categoria} tamanho={medida.midiaLista} />}
                valor={preco === null ? '—' : formatarCentavos(preco)}
                rotuloAcessivel={`${produto.nomeExibicao}, ${detalhe}, ${preco === null ? 'sem preço' : formatarCentavos(preco)}${selecionandoEstoque ? ', ajustar estoque' : ''}`}
                onPress={() => onSelecionarProduto?.(produto, selecionandoEstoque)} />
            </Entrada>
          );
        })}
      </CartaoV4>
    );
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
        <View style={styles.cabecalho}>
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}
            style={[tipo.titulo, styles.flexivel, { color: tema.tinta }]}>
            Produtos
          </Text>
          <Botao icone="plus" tamanho="medio" ajustado onPress={onNovoProduto}>Novo produto</Botao>
        </View>

        <View style={styles.acoes}>
          <Pilula icone="tag" onPress={onAbrirCategorias}>Categorias</Pilula>
          <Pilula icone="box" ativa={selecionandoEstoque} onPress={() => definirSelecionandoEstoque((atual) => !atual)}>
            Ajustar estoque
          </Pilula>
        </View>

        <View style={[styles.busca, { backgroundColor: tema.superficie }]}>
          <Icone nome="search" cor={tema.tintaFraca} tamanho={medida.icone.botao} />
          <TextInput
            style={[tipo.corpo, styles.buscaInput, { color: tema.tinta }]}
            placeholder="Buscar por nome"
            placeholderTextColor={tema.placeholder}
            value={busca}
            onChangeText={setBusca}
            onSubmitEditing={() => alterarFiltros({ nome: busca })}
            returnKeyType="search"
            maxLength={100}
            accessibilityLabel="Buscar por nome"
          />
          {busca ? (
            <Tocavel accessibilityRole="button" accessibilityLabel="Limpar busca" onPress={() => setBusca('')} style={styles.limpar}>
              <Icone nome="close" cor={tema.tintaFraca} tamanho={medida.icone.pequeno} />
            </Tocavel>
          ) : null}
        </View>

        <View style={styles.chips}>
          <FileiraChips rotulo="Categoria" valor={filtros.categoria} onChange={(id) => alterarFiltros({ categoria: id })}
            opcoes={chips.map(({ id, rotulo }) => ({ id, rotulo }))} />
        </View>

        {selecionandoEstoque && (
          <View style={styles.instrucao}>
            <NotaV4 tema={tema} icone="box" cor={tema.sucesso}>Toque no produto que deseja ajustar.</NotaV4>
          </View>
        )}

        <TituloSecao
          titulo={`${lista.totalRegistros} ${lista.totalRegistros === 1 ? 'produto' : 'produtos'}`}
          acao={rotuloOrdenacao}
          onAcao={alternarOrdenacao}
        />
        <Tocavel accessibilityRole="button" accessibilityLabel={`Filtro de estoque: ${rotuloEstoque}. Tocar para trocar`}
          onPress={alternarEstoque} style={styles.filtroEstoque} escala={false}>
          <Icone nome="filter" cor={tema.tintaFraca} tamanho={medida.icone.pequeno} />
          <Text style={[tipo.apoioForte, { color: tema.tintaFraca }]}>Estoque: {rotuloEstoque}</Text>
        </Tocavel>

        {renderConteudoLista()}

        {podeCarregarMais && (
          <View style={styles.carregarMais}>
            {erroMais ? <Text style={[tipo.apoio, { color: tema.textoErro }]}>{erroMais}</Text> : null}
            <Botao variante="texto" tamanho="medio" carregando={carregandoMais} onPress={carregarMais}>
              {erroMais ? 'Tentar de novo' : 'Carregar mais'}
            </Botao>
          </View>
        )}
      </ScrollView>

      <BarraNavegacao abaAtiva="produtos" aplicarAreaSegura={false} />
    </View>
  );
}

// Produtos.png / Vazio.png: superfícies sobre o fundo, chips em "seleção", selos de SELOS.
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: { flex: 1, backgroundColor: tema.fundo },
  flexivel: { flex: 1, minWidth: 0 },
  centro: { textAlign: 'center' },
  conteudo: { paddingHorizontal: grade.margem },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, minHeight: medida.cabecalho },
  acoes: { flexDirection: 'row', gap: grade.gutter, marginTop: espaco.x4 },
  pilula: {
    flex: 1, minHeight: medida.pilulaPequena, borderRadius: medida.pilulaPequena / 2, paddingHorizontal: medida.pilulaPadding,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espaco.x2,
  },
  busca: {
    minHeight: medida.campo, borderRadius: raio.r26, paddingHorizontal: espaco.x5, marginTop: espaco.x6,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x3,
  },
  buscaInput: { flex: 1, minWidth: 0, paddingVertical: espaco.x3 },
  limpar: { width: medida.alvoMinimo, height: medida.alvoMinimo, alignItems: 'center', justifyContent: 'center', marginRight: -espaco.x3 },
  chips: { marginTop: espaco.x4 },
  instrucao: { marginTop: espaco.x4 },
  filtroEstoque: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.x1, alignSelf: 'flex-start',
    minHeight: medida.alvoMinimo, marginTop: -grade.secaoConteudo, marginBottom: espaco.x2,
  },
  estado: { gap: espaco.x3 },
  carregarMais: { alignItems: 'center', marginTop: espaco.x4, gap: espaco.x2 },
  vazioConteudo: { flexGrow: 1, paddingHorizontal: grade.margem },
  ilustracao: { height: medida.ilustracao.altura, marginTop: espaco.x8, marginBottom: espaco.x6, alignItems: 'center', justifyContent: 'center' },
  cartaoIlustracao: { position: 'absolute', borderRadius: medida.ilustracao.raio, alignItems: 'center', justifyContent: 'center' },
  vazioTexto: { marginTop: espaco.x3, paddingHorizontal: espaco.x3 },
  espacador: { flex: 1, minHeight: espaco.x8 },
  vazioAcoes: { gap: espaco.x3 },
}));
