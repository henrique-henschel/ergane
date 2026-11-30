import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { useSessao } from '../../auth/ProvedorSessao';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { grade, temas } from '../../../theme';
import { listarCategorias } from '../../services/categorias';
import { listarProdutos } from '../../services/produtos';
import { FILTROS_PRODUTOS_INICIAIS, filtrosProdutosAtivos } from '../../utils/filtrosProdutos';
import { estadoEstoque, paraProdutoDasTelas } from '../../utils/produtoExibicao';
import { formatarPreco } from '../../utils/dinheiro';

// UC04: filtro pela situação da quantidade (D03 pendente: só descreve o estado registrado)
const OPCOES_ESTOQUE = [
  { valor: null, rotulo: 'Todos' },
  { valor: 'COM_SALDO', rotulo: 'Com saldo' },
  { valor: 'SEM_SALDO', rotulo: 'Sem estoque' },
  { valor: 'SALDO_DESCONHECIDO', rotulo: 'Saldo desconhecido' },
  { valor: 'SEM_ACOMPANHAMENTO', rotulo: 'Sem controle' },
];

const ESPERA_BUSCA_MS = 300;

const ESTILO_ICONE_POR_TIPO = {
  pastel: { fundo: '#FBE8CC', cor: '#9A5B13' },
  coxinha: { fundo: '#FBE8CC', cor: '#9A5B13' },
  talheres: { fundo: '#FBE8CC', cor: '#9A5B13' },
  bebida: { fundo: '#E0ECFE', cor: '#2E66B8' },
  doce: { fundo: '#FCE7F3', cor: '#A8385D' },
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

function IconeMais({ cor = '#FFFFFF', tamanho = 12 }) {
  return (
    <View style={{ width: tamanho, height: tamanho, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: tamanho, height: 1.8, borderRadius: 1, backgroundColor: cor }} />
      <View style={{ position: 'absolute', width: 1.8, height: tamanho, borderRadius: 1, backgroundColor: cor }} />
    </View>
  );
}

function IconeEtiqueta({ cor = '#1A1A18' }) {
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

function IconeCaixa({ cor = '#1A1A18', tamanho = 16 }) {
  const largura = tamanho;
  const altura = tamanho * 0.92;
  return (
    <View style={{ width: largura, height: altura, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: largura - 2,
          height: altura - 2,
          borderWidth: 1.6,
          borderColor: cor,
          borderRadius: 3.5,
          overflow: 'hidden',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: '100%',
            height: 1.4,
            backgroundColor: cor,
            marginTop: Math.round(altura * 0.28),
          }}
        />
        <View
          style={{
            width: 1.4,
            height: Math.round(altura * 0.52),
            backgroundColor: cor,
          }}
        />
      </View>
    </View>
  );
}

function IconeLupa({ cor = '#8B8B86' }) {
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
  const paleta = ESTILO_ICONE_POR_TIPO[tipo] || ESTILO_ICONE_POR_TIPO.pastel;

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

function IconeNavInicio({ cor }) {
  return (
    <View style={{ width: 20, height: 19, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View
        style={{
          width: 11,
          height: 11,
          borderTopWidth: 1.7,
          borderLeftWidth: 1.7,
          borderColor: cor,
          transform: [{ rotate: '45deg' }],
          marginBottom: -6,
        }}
      />
      <View
        style={{
          width: 13,
          height: 10,
          borderLeftWidth: 1.7,
          borderRightWidth: 1.7,
          borderBottomWidth: 1.7,
          borderColor: cor,
          borderBottomLeftRadius: 2,
          borderBottomRightRadius: 2,
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            width: 4.5,
            height: 5,
            borderTopWidth: 1.5,
            borderLeftWidth: 1.5,
            borderRightWidth: 1.5,
            borderColor: cor,
            borderTopLeftRadius: 1.5,
            borderTopRightRadius: 1.5,
          }}
        />
      </View>
    </View>
  );
}

function IconeNavVender({ cor }) {
  return (
    <View
      style={{
        width: 19,
        height: 19,
        borderRadius: 9.5,
        borderWidth: 1.6,
        borderColor: cor,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <IconeMais cor={cor} tamanho={8} />
    </View>
  );
}

function IconeNavAnalises({ cor }) {
  return (
    <View style={{ width: 18, height: 17, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3 }}>
      <View style={{ width: 2, height: 7, backgroundColor: cor, borderRadius: 1 }} />
      <View style={{ width: 2, height: 14, backgroundColor: cor, borderRadius: 1 }} />
      <View style={{ width: 2, height: 10, backgroundColor: cor, borderRadius: 1 }} />
    </View>
  );
}

function IconeNavAjustes({ cor }) {
  return (
    <View style={{ width: 18, height: 16, justifyContent: 'center', gap: 5 }}>
      <View style={{ height: 1.6, width: 16, backgroundColor: cor, borderRadius: 1, justifyContent: 'center' }}>
        <View
          style={{
            width: 5,
            height: 5,
            borderRadius: 2.5,
            backgroundColor: '#FFFFFF',
            borderWidth: 1.5,
            borderColor: cor,
            marginLeft: 3,
          }}
        />
      </View>
      <View style={{ height: 1.6, width: 16, backgroundColor: cor, borderRadius: 1, justifyContent: 'center' }}>
        <View
          style={{
            width: 5,
            height: 5,
            borderRadius: 2.5,
            backgroundColor: '#FFFFFF',
            borderWidth: 1.5,
            borderColor: cor,
            marginLeft: 9,
          }}
        />
      </View>
    </View>
  );
}

function IconeVoltar({ cor = '#171716' }) {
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
function CatalogoVazio({ onVoltar, onCadastrar, onNavegar, fontRegular, fontMedium, fontSemiBold, fontBold }) {
  const tema = useTema();
  const styles = estilosProdutos(tema);
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.vazioConteudo} showsVerticalScrollIndicator={false}>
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
            style={[styles.vazioTituloTopo, fontSemiBold ? { fontFamily: fontSemiBold } : null]}
          >
            Produtos
          </Text>
          <View style={styles.vazioBotaoEspaco} />
        </View>

        <View style={styles.vazioIlustracao} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.vazioCartao, styles.vazioCartaoEsquerda]}>
            <View style={{ transform: [{ scale: 1.8 }] }}>
              <IconeBebida cor="#2E66B8" />
            </View>
          </View>
          <View style={[styles.vazioCartao, styles.vazioCartaoDireita]}>
            <View style={{ transform: [{ scale: 1.8 }] }}>
              <IconeDoce cor="#5B428A" />
            </View>
          </View>
          <View style={[styles.vazioCartao, styles.vazioCartaoCentro]}>
            <View style={{ transform: [{ scale: 2.3 }] }}>
              <IconePastel cor="#9A5B13" />
            </View>
          </View>
        </View>

        <Text style={[styles.vazioTitulo, fontBold ? { fontFamily: fontBold } : null]}>
          Seu catálogo começa aqui
        </Text>
        <Text style={[styles.vazioTexto, fontRegular ? { fontFamily: fontRegular } : null]}>
          Cadastre o que você vende para registrar vendas com um toque e acompanhar o estoque.
        </Text>

        <View style={styles.vazioEspacador} />

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.vazioBotaoCadastrar}
          onPress={onCadastrar}
          accessibilityRole="button"
        >
          <IconeMais cor="#BDF79A" tamanho={12} />
          <Text style={[styles.vazioTextoCadastrar, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
            Cadastrar primeiro produto
          </Text>
        </TouchableOpacity>
      </ScrollView>
      <BarraNavegacaoFlutuante onNavegar={onNavegar} fontMedium={fontMedium} fontSemiBold={fontSemiBold} />
    </SafeAreaView>
  );
}

function BarraNavegacaoFlutuante({ abaAtiva = 'produtos', onNavegar, fontMedium, fontSemiBold }) {
  const tema = useTema();
  const styles = estilosProdutos(tema);
  const abas = [
    { id: 'inicio', rotulo: 'Início' },
    { id: 'vender', rotulo: 'Vender' },
    { id: 'produtos', rotulo: 'Produtos' },
    { id: 'analises', rotulo: 'Análises' },
    { id: 'ajustes', rotulo: 'Ajustes' },
  ];

  function renderIcone(id, ativo) {
    const cor = ativo ? tema.destaqueTexto : tema.navInativo;
    if (id === 'inicio') return <IconeNavInicio cor={cor} />;
    if (id === 'vender') return <IconeNavVender cor={cor} />;
    if (id === 'produtos') return <IconeCaixa cor={cor} tamanho={18} />;
    if (id === 'analises') return <IconeNavAnalises cor={cor} />;
    return <IconeNavAjustes cor={cor} />;
  }

  return (
    <View style={styles.dockContainer} pointerEvents="box-none">
      <View style={styles.dock}>
        {abas.map((aba) => {
          const ativo = abaAtiva === aba.id;
          return (
            <TouchableOpacity
              key={aba.id}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: ativo }}
              style={[styles.dockItem, ativo && styles.dockItemAtivo]}
              onPress={() => onNavegar && onNavegar(aba.id)}
            >
              {renderIcone(aba.id, ativo)}
              <Text
                style={[
                  styles.dockTexto,
                  fontMedium ? { fontFamily: fontMedium } : null,
                  ativo && styles.dockTextoAtivo,
                  ativo && fontSemiBold ? { fontFamily: fontSemiBold } : null,
                ]}
              >
                {aba.rotulo}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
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
  onNavegar,
}) {
  const tema = useTema();
  const styles = estilosProdutos(tema);
  const [fontesCarregadas] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const { requisitar } = useSessao();

  const [busca, setBusca] = useState(filtros.nome);
  const [categorias, setCategorias] = useState([]);
  const [tentativa, setTentativa] = useState(0);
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

  const fontRegular = fontesCarregadas ? 'PlusJakartaSans_400Regular' : undefined;
  const fontMedium = fontesCarregadas ? 'PlusJakartaSans_500Medium' : undefined;
  const fontSemiBold = fontesCarregadas ? 'PlusJakartaSans_600SemiBold' : undefined;
  const fontBold = fontesCarregadas ? 'PlusJakartaSans_700Bold' : undefined;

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
    let ativa = true;
    setLista((atual) => ({ ...atual, estado: 'carregando', erro: null }));
    setErroMais(null);
    listarProdutos(requisitar, filtros, 0)
      .then((pagina) => {
        if (!ativa) return;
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
        if (ativa) setLista((atual) => ({ ...atual, estado: 'erro', erro: erro.message }));
      });
    return () => {
      ativa = false;
    };
  }, [filtros, requisitar, tentativa]);

  async function carregarMais() {
    if (carregandoMais) return;
    setCarregandoMais(true);
    setErroMais(null);
    try {
      const pagina = await listarProdutos(requisitar, filtros, lista.pagina + 1);
      setLista((atual) => ({
        ...atual,
        produtos: [...atual.produtos, ...pagina.registros],
        pagina: pagina.pagina,
        totalPaginas: pagina.totalPaginas,
        totalRegistros: pagina.totalRegistros,
      }));
    } catch (erro) {
      setErroMais(erro.message);
    } finally {
      setCarregandoMais(false);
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

  const catalogoVazio =
    lista.estado === 'pronto' && lista.totalRegistros === 0 && !filtrosProdutosAtivos(filtros) && !busca.trim();

  if (catalogoVazio) {
    return (
      <CatalogoVazio
        onVoltar={onVoltarVazio}
        onCadastrar={onNovoProduto}
        onNavegar={onNavegar}
        fontRegular={fontRegular}
        fontMedium={fontMedium}
        fontSemiBold={fontSemiBold}
        fontBold={fontBold}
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
    if (lista.estado === 'carregando') {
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
            style={[styles.estadoVazioTexto, fontRegular ? { fontFamily: fontRegular } : null]}
          >
            {lista.erro || 'Não foi possível carregar os produtos.'}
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

    if (produtos.length === 0) {
      return (
        <View style={styles.estadoVazio}>
          <Text style={[styles.estadoVazioTexto, fontRegular ? { fontFamily: fontRegular } : null]}>
            Nenhum produto encontrado.
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.botaoEstado}
            onPress={limparFiltros}
            accessibilityRole="button"
          >
            <Text style={[styles.textoBotaoEstado, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
              Limpar filtros
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return produtos.map((produto, index) => {
      const estoque = estadoEstoque(produto.quantidade);
      const ehUltimo = index === produtos.length - 1;
      // Sem a lista de categorias (falha ao carregar), não afirmar "Sem categoria" para quem tem uma
      const nomeCategoria = produto.categoria || (produto.categoriaId ? 'Categoria' : 'Sem categoria');

      return (
        <View key={produto.id}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.linhaProduto}
            onPress={() => onSelecionarProduto && onSelecionarProduto(produto)}
            accessibilityRole="button"
          >
            <IconeProduto tipo={obterTipoIcone(produto)} />

            <View style={styles.infoProduto}>
              <Text
                numberOfLines={1}
                style={[styles.nomeProduto, fontSemiBold ? { fontFamily: fontSemiBold } : null]}
              >
                {produto.nomeExibicao}
              </Text>

              <View style={styles.subinfoLinha}>
                {estoque.tipo === 'baixo' && (
                  <View style={styles.badgeEstoqueBaixo}>
                    <Text
                      style={[
                        styles.textoBadgeEstoqueBaixo,
                        fontSemiBold ? { fontFamily: fontSemiBold } : null,
                      ]}
                    >
                      Estoque baixo
                    </Text>
                  </View>
                )}

                {estoque.tipo === 'semEstoque' && (
                  <View style={styles.badgeSemEstoque}>
                    <Text
                      style={[
                        styles.textoBadgeSemEstoque,
                        fontSemiBold ? { fontFamily: fontSemiBold } : null,
                      ]}
                    >
                      Sem estoque
                    </Text>
                  </View>
                )}

                <Text
                  numberOfLines={1}
                  style={[styles.subinfoTexto, fontRegular ? { fontFamily: fontRegular } : null]}
                >
                  {estoque.tipo === 'semEstoque' ? nomeCategoria : `${nomeCategoria} · ${estoque.texto}`}
                </Text>
              </View>
            </View>

            <Text style={[styles.precoProduto, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
              {formatarPreco(produto.preco)}
            </Text>
          </TouchableOpacity>

          {!ehUltimo && <View style={styles.divisor} />}
        </View>
      );
    });
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Cabeçalho da tela */}
        <View style={styles.cabecalho}>
          <Text
            accessibilityRole="header"
            style={[styles.titulo, fontBold ? { fontFamily: fontBold } : null]}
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
            <Text style={[styles.textoBotaoNovoProduto, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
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
            <Text style={[styles.textoBotaoAcao, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
              Categorias
            </Text>
          </TouchableOpacity>
        </View>

        {/* Campo de busca */}
        <View style={styles.buscaContainer}>
          <IconeLupa cor={tema.tintaFraca} />
          <TextInput
            style={[styles.buscaInput, fontRegular ? { fontFamily: fontRegular } : null]}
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
                <Text
                  style={[
                    styles.chipTexto,
                    fontMedium ? { fontFamily: fontMedium } : null,
                    ativo && styles.chipTextoAtivo,
                    ativo && fontSemiBold ? { fontFamily: fontSemiBold } : null,
                  ]}
                >
                  {chip.rotulo}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Contador, estoque e ordenação */}
        <View style={styles.listaCabecalho}>
          <Text style={[styles.contadorProdutos, fontBold ? { fontFamily: fontBold } : null]}>
            {lista.totalRegistros}{' '}
            {lista.totalRegistros === 1 ? 'produto' : 'produtos'}
          </Text>

          <View style={styles.listaAcoes}>
            <TouchableOpacity activeOpacity={0.7} onPress={alternarEstoque} accessibilityRole="button">
              <Text style={[styles.ordenarTexto, fontMedium ? { fontFamily: fontMedium } : null]}>
                Estoque: {rotuloEstoque}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity activeOpacity={0.7} onPress={alternarOrdenacao} accessibilityRole="button">
              <Text style={[styles.ordenarTexto, fontMedium ? { fontFamily: fontMedium } : null]}>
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
              <Text style={[styles.estadoVazioTexto, fontRegular ? { fontFamily: fontRegular } : null]}>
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
                <Text style={[styles.textoBotaoEstado, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
                  {erroMais ? 'Tentar de novo' : 'Carregar mais'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <BarraNavegacaoFlutuante
        abaAtiva="produtos"
        onNavegar={onNavegar}
        fontMedium={fontMedium}
        fontSemiBold={fontSemiBold}
      />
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
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 18 : 18,
    paddingBottom: 112,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  titulo: {
    fontSize: 28,
    fontWeight: '700',
    color: '#171716',
    letterSpacing: -0.5,
  },
  botaoNovoProduto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#171716',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
  },
  textoBotaoNovoProduto: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  acoesLinha: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  botaoAcaoSecundaria: {
    flex: 1,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    shadowColor: '#000000',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  textoBotaoAcao: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A1A18',
  },
  buscaContainer: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  buscaInput: {
    flex: 1,
    fontSize: 14,
    color: '#171716',
    paddingVertical: 0,
  },
  chipsScroll: {
    marginBottom: 20,
  },
  chipsContainer: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
  },
  chipAtivo: {
    backgroundColor: '#171716',
  },
  chipTexto: {
    fontSize: 13,
    fontWeight: '500',
    color: '#2B2B28',
  },
  chipTextoAtivo: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  listaCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  contadorProdutos: {
    fontSize: 17,
    fontWeight: '700',
    color: '#171716',
  },
  listaAcoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  ordenarTexto: {
    fontSize: 13,
    fontWeight: '500',
    color: '#7A7A75',
  },
  cardLista: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  linhaProduto: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },
  iconeProdutoBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoProduto: {
    flex: 1,
    minWidth: 0,
  },
  nomeProduto: {
    fontSize: 15,
    fontWeight: '600',
    color: '#171716',
  },
  subinfoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  badgeEstoqueBaixo: {
    backgroundColor: '#FBE8CC',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  textoBadgeEstoqueBaixo: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9A5B13',
  },
  badgeSemEstoque: {
    backgroundColor: '#EDEDEA',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  textoBadgeSemEstoque: {
    fontSize: 11,
    fontWeight: '600',
    color: '#5E5E5A',
  },
  subinfoTexto: {
    flexShrink: 1,
    fontSize: 12,
    color: '#7C7C77',
  },
  precoProduto: {
    fontSize: 15,
    fontWeight: '600',
    color: '#171716',
    marginLeft: 6,
  },
  divisor: {
    height: 1,
    backgroundColor: '#F2F1EC',
  },
  estadoVazio: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  estadoVazioTexto: {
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
  carregarMaisArea: {
    alignItems: 'center',
    marginTop: 14,
  },
  dockContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
  },
  dock: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  dockItem: {
    flex: 1,
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dockItemAtivo: {
    backgroundColor: '#BDF79A',
  },
  dockTexto: {
    fontSize: 10,
    fontWeight: '500',
    color: '#73736E',
  },
  dockTextoAtivo: {
    color: '#142912',
    fontWeight: '600',
  },
  vazioConteudo: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 14 : 14,
    paddingBottom: grade.rodapeComNav,
  },
  vazioTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vazioBotaoVoltar: {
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
  vazioBotaoEspaco: {
    width: 42,
    height: 42,
  },
  vazioTituloTopo: {
    fontSize: 16,
    fontWeight: '600',
    color: '#171716',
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
    backgroundColor: '#E0ECFE',
    transform: [{ translateX: -62 }, { translateY: -6 }, { rotate: '-10deg' }],
  },
  vazioCartaoDireita: {
    backgroundColor: '#E6DAF8',
    transform: [{ translateX: 62 }, { translateY: -12 }, { rotate: '10deg' }],
  },
  vazioCartaoCentro: {
    width: 112,
    height: 112,
    borderRadius: 26,
    backgroundColor: '#FBE8CC',
    transform: [{ translateY: 18 }],
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  vazioTitulo: {
    fontSize: 28,
    fontWeight: '700',
    color: '#171716',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  vazioTexto: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5E5E5A',
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  vazioEspacador: {
    flex: 1,
    minHeight: 32,
  },
  vazioBotaoCadastrar: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#171716',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  vazioTextoCadastrar: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

const escuro = temas.escuro;
const coresEscuras = {
  container: { backgroundColor: escuro.fundo },
  botaoNovoProduto: { backgroundColor: escuro.cta },
  textoBotaoNovoProduto: { color: escuro.ctaTexto },
  chipAtivo: { backgroundColor: escuro.selecao },
  chipTextoAtivo: { color: escuro.selecaoTexto },
  badgeEstoqueBaixo: { backgroundColor: escuro.atencao[0] },
  textoBadgeEstoqueBaixo: { color: escuro.atencao[1] },
  badgeSemEstoque: { backgroundColor: escuro.neutro[0] },
  textoBadgeSemEstoque: { color: escuro.neutro[1] },
  divisor: { backgroundColor: escuro.linha },
  botaoEstado: { backgroundColor: escuro.elevada },
  dock: { backgroundColor: escuro.navFundo },
  dockItemAtivo: { backgroundColor: escuro.destaque },
  dockTexto: { color: escuro.navInativo },
  dockTextoAtivo: { color: escuro.destaqueTexto },
  vazioBotaoCadastrar: { backgroundColor: escuro.cta },
  vazioTextoCadastrar: { color: escuro.ctaTexto },
};
for (const nome of ['botaoAcaoSecundaria', 'buscaContainer', 'chip', 'cardLista', 'vazioBotaoVoltar']) {
  coresEscuras[nome] = { backgroundColor: escuro.superficie };
}
for (const nome of ['titulo', 'textoBotaoAcao', 'buscaInput', 'chipTexto', 'contadorProdutos', 'nomeProduto',
  'precoProduto', 'textoBotaoEstado', 'vazioTituloTopo', 'vazioTitulo']) {
  coresEscuras[nome] = { color: escuro.tinta };
}
for (const nome of ['ordenarTexto', 'subinfoTexto', 'estadoVazioTexto', 'vazioTexto']) {
  coresEscuras[nome] = { color: escuro.tintaSuave };
}
const estilosEscuros = {
  ...styles,
  ...Object.fromEntries(Object.entries(coresEscuras).map(([nome, cor]) => [nome, [styles[nome], cor]])),
};

function estilosProdutos(tema) {
  return tema.nome === 'escuro' ? estilosEscuros : styles;
}
