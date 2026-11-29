import { useMemo, useState } from 'react';
import {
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

import produtosIniciais from '../../mocks/produtos';

const CATEGORIAS = ['Todos', 'Salgados', 'Bebidas', 'Doces'];
const LIMITE_ESTOQUE_BAIXO = 10;

const CATEGORIA_PARA_ABA = {
  Salgado: 'Salgados',
  Suco: 'Bebidas',
  Doce: 'Doces',
};

const ESTILO_ICONE_POR_TIPO = {
  pastel: { fundo: '#FBE8CC', cor: '#9A5B13' },
  coxinha: { fundo: '#FBE8CC', cor: '#9A5B13' },
  talheres: { fundo: '#FBE8CC', cor: '#9A5B13' },
  bebida: { fundo: '#E0ECFE', cor: '#2E66B8' },
  doce: { fundo: '#FCE7F3', cor: '#A8385D' },
};

function obterTipoIcone(produto) {
  const nome = (produto?.nome || '').toLowerCase();

  if (nome.includes('pastel') || nome.includes('esfirra')) {
    return 'pastel';
  }
  if (nome.includes('coxinha') || nome.includes('kibe')) {
    return 'coxinha';
  }
  if (
    produto?.categoria === 'Suco' ||
    nome.includes('água') ||
    nome.includes('refrigerante') ||
    nome.includes('caldo')
  ) {
    return 'bebida';
  }
  if (produto?.categoria === 'Doce') {
    return 'doce';
  }
  return 'talheres';
}

function obterNomeCategoria(categoria) {
  if (!categoria) {
    return 'Sem categoria';
  }
  return CATEGORIA_PARA_ABA[categoria] || categoria;
}

function formatarPreco(valor) {
  return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;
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

function BarraNavegacaoFlutuante({ abaAtiva = 'produtos', onNavegar, fontMedium, fontSemiBold }) {
  const abas = [
    { id: 'inicio', rotulo: 'Início' },
    { id: 'vender', rotulo: 'Vender' },
    { id: 'produtos', rotulo: 'Produtos' },
    { id: 'analises', rotulo: 'Análises' },
    { id: 'ajustes', rotulo: 'Ajustes' },
  ];

  function renderIcone(id, ativo) {
    const cor = ativo ? '#142912' : '#73736E';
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
  produtos = produtosIniciais,
  onAbrirCatalogo,
  onSelecionarProduto,
  onNovoProduto,
  onNavegar,
}) {
  const [fontesCarregadas] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  const [busca, setBusca] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');
  const [ordenacao, setOrdenacao] = useState('az');

  const fontRegular = fontesCarregadas ? 'PlusJakartaSans_400Regular' : undefined;
  const fontMedium = fontesCarregadas ? 'PlusJakartaSans_500Medium' : undefined;
  const fontSemiBold = fontesCarregadas ? 'PlusJakartaSans_600SemiBold' : undefined;
  const fontBold = fontesCarregadas ? 'PlusJakartaSans_700Bold' : undefined;

  const produtosFiltrados = useMemo(() => {
    const termo = busca.toLowerCase().trim();

    const filtrados = produtos.filter((produto) => {
      if (produto.arquivado) {
        return false;
      }

      const correspondeBusca = !termo || produto.nome.toLowerCase().includes(termo);
      const categoriaAba = CATEGORIA_PARA_ABA[produto.categoria];
      const correspondeCategoria =
        categoriaAtiva === 'Todos' || categoriaAba === categoriaAtiva;

      return correspondeBusca && correspondeCategoria;
    });

    return [...filtrados].sort((a, b) =>
      ordenacao === 'za'
        ? b.nome.localeCompare(a.nome, 'pt-BR')
        : a.nome.localeCompare(b.nome, 'pt-BR')
    );
  }, [produtos, busca, categoriaAtiva, ordenacao]);

  function alternarOrdenacao() {
    setOrdenacao((atual) => (atual === 'az' ? 'za' : 'az'));
  }

  const rotuloOrdenacao = ordenacao === 'za' ? 'Ordenar: Z–A' : 'Ordenar: A–Z';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Cabeçalho da tela */}
        <View style={styles.cabecalho}>
          <Text style={[styles.titulo, fontBold ? { fontFamily: fontBold } : null]}>
            Produtos
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.botaoNovoProduto}
            onPress={onNovoProduto}
            accessibilityRole="button"
          >
            <IconeMais cor="#FFFFFF" tamanho={11} />
            <Text style={[styles.textoBotaoNovoProduto, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
              Novo produto
            </Text>
          </TouchableOpacity>
        </View>

        {/* Ações secundárias */}
        <View style={styles.acoesLinha}>
          <TouchableOpacity activeOpacity={0.8} style={styles.botaoAcaoSecundaria}>
            <IconeEtiqueta cor="#1A1A18" />
            <Text style={[styles.textoBotaoAcao, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
              Categorias
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.botaoAcaoSecundaria}
            onPress={onAbrirCatalogo}
          >
            <IconeCaixa cor="#1A1A18" tamanho={15} />
            <Text style={[styles.textoBotaoAcao, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
              Ajustar estoque
            </Text>
          </TouchableOpacity>
        </View>

        {/* Campo de busca */}
        <View style={styles.buscaContainer}>
          <IconeLupa cor="#8B8B86" />
          <TextInput
            style={[styles.buscaInput, fontRegular ? { fontFamily: fontRegular } : null]}
            placeholder="Buscar por nome"
            placeholderTextColor="#969690"
            value={busca}
            onChangeText={setBusca}
            returnKeyType="search"
          />
        </View>

        {/* Filtros de categoria */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContainer}
          style={styles.chipsScroll}
        >
          {CATEGORIAS.map((categoria) => {
            const ativo = categoriaAtiva === categoria;
            return (
              <TouchableOpacity
                key={categoria}
                activeOpacity={0.8}
                style={[styles.chip, ativo && styles.chipAtivo]}
                onPress={() => setCategoriaAtiva(categoria)}
              >
                <Text
                  style={[
                    styles.chipTexto,
                    fontMedium ? { fontFamily: fontMedium } : null,
                    ativo && styles.chipTextoAtivo,
                    ativo && fontSemiBold ? { fontFamily: fontSemiBold } : null,
                  ]}
                >
                  {categoria}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Contador e ordenação */}
        <View style={styles.listaCabecalho}>
          <Text style={[styles.contadorProdutos, fontBold ? { fontFamily: fontBold } : null]}>
            {produtosFiltrados.length}{' '}
            {produtosFiltrados.length === 1 ? 'produto' : 'produtos'}
          </Text>

          <TouchableOpacity activeOpacity={0.7} onPress={alternarOrdenacao}>
            <Text style={[styles.ordenarTexto, fontMedium ? { fontFamily: fontMedium } : null]}>
              {rotuloOrdenacao}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Card único com a lista de produtos */}
        <View style={styles.cardLista}>
          {produtosFiltrados.length === 0 ? (
            <View style={styles.estadoVazio}>
              <Text style={[styles.estadoVazioTexto, fontRegular ? { fontFamily: fontRegular } : null]}>
                Nenhum produto encontrado.
              </Text>
            </View>
          ) : (
            produtosFiltrados.map((produto, index) => {
              const possuiControle =
                produto.controlaEstoque &&
                produto.quantidade !== null &&
                produto.quantidade !== undefined;
              const semEstoque = possuiControle && produto.quantidade === 0;
              const estoqueBaixo =
                possuiControle &&
                produto.quantidade > 0 &&
                produto.quantidade <= LIMITE_ESTOQUE_BAIXO;
              const ehUltimo = index === produtosFiltrados.length - 1;
              const nomeCategoria = obterNomeCategoria(produto.categoria);

              return (
                <View key={produto.id}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={styles.linhaProduto}
                    onPress={() => onSelecionarProduto && onSelecionarProduto(produto)}
                  >
                    <IconeProduto tipo={obterTipoIcone(produto)} />

                    <View style={styles.infoProduto}>
                      <Text
                        numberOfLines={1}
                        style={[styles.nomeProduto, fontSemiBold ? { fontFamily: fontSemiBold } : null]}
                      >
                        {produto.nome}
                      </Text>

                      <View style={styles.subinfoLinha}>
                        {estoqueBaixo && (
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

                        {semEstoque && (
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
                          {!possuiControle
                            ? `${nomeCategoria} · Sem controle de estoque`
                            : `${nomeCategoria} · ${produto.quantidade} em estoque`}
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
            })
          )}
        </View>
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
});
