import { useEffect, useRef, useState } from 'react';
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
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import AjustarEstoque from './AjustarEstoque';
import { marca } from '../../../theme';
import { useSessao } from '../../auth/ProvedorSessao';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { ajustarQuantidadeProduto, arquivarProduto, buscarProduto, novaChaveOperacao } from '../../services/produtos';
import { formatarPreco } from '../../utils/dinheiro';
import {
  NAO_INFORMADO,
  estadoEstoque,
  formatarSaldo,
  paraProdutoDasTelas,
  textoOuNaoInformado,
} from '../../utils/produtoExibicao';

// Tipo do desenho → paleta da categoria em tema.categoria (tokens.md · "Categorias de produto")
const PALETA_HERO = {
  pastel: 'salgados',
  coxinha: 'salgados',
  talheres: 'salgados',
  bebida: 'bebidas',
  doce: 'doces',
  neutro: 'outros',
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
  if (categoria.includes('salgad')) {
    return 'talheres';
  }
  return 'neutro';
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

function IconeEditar({ cor }) {
  return (
    <View style={{ width: 17, height: 17, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 13,
          height: 5,
          borderWidth: 1.5,
          borderColor: cor,
          borderRadius: 1.5,
          transform: [{ rotate: '-45deg' }],
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View style={{ width: 2.5, height: '100%', borderRightWidth: 1.2, borderColor: cor }} />
      </View>
      <View
        style={{
          position: 'absolute',
          bottom: 2,
          left: 2,
          width: 0,
          height: 0,
          borderTopWidth: 3.5,
          borderTopColor: cor,
          borderRightWidth: 3.5,
          borderRightColor: 'transparent',
        }}
      />
    </View>
  );
}

function IconeInfo({ cor }) {
  return (
    <View
      style={{
        width: 18,
        height: 18,
        borderRadius: 9,
        borderWidth: 1.5,
        borderColor: cor,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 1,
      }}
    >
      <View style={{ width: 2, height: 2, borderRadius: 1, backgroundColor: cor, marginBottom: 1.5 }} />
      <View style={{ width: 1.8, height: 5.5, borderRadius: 1, backgroundColor: cor }} />
    </View>
  );
}

function DesenhoProduto({ tipo, cor, escala = 1 }) {
  return (
    <View style={{ transform: [{ scale: escala }] }}>
      {tipo === 'pastel' && (
        <View style={{ width: 22, height: 18, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: 20,
              height: 11,
              borderTopLeftRadius: 11,
              borderTopRightRadius: 11,
              borderBottomLeftRadius: 2,
              borderBottomRightRadius: 2,
              borderWidth: 1.7,
              borderColor: cor,
            }}
          />
          <View style={{ flexDirection: 'row', gap: 2.8, marginTop: -1 }}>
            <View style={{ width: 1.8, height: 2.8, backgroundColor: cor, borderRadius: 1 }} />
            <View style={{ width: 1.8, height: 2.8, backgroundColor: cor, borderRadius: 1 }} />
            <View style={{ width: 1.8, height: 2.8, backgroundColor: cor, borderRadius: 1 }} />
            <View style={{ width: 1.8, height: 2.8, backgroundColor: cor, borderRadius: 1 }} />
          </View>
        </View>
      )}

      {tipo === 'coxinha' && (
        <View style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: 13,
              height: 13,
              borderTopLeftRadius: 1,
              borderTopRightRadius: 7.5,
              borderBottomLeftRadius: 7.5,
              borderBottomRightRadius: 7.5,
              borderWidth: 1.7,
              borderColor: cor,
              transform: [{ rotate: '45deg' }],
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View style={{ width: 2.6, height: 2.6, borderRadius: 1.3, backgroundColor: cor }} />
          </View>
        </View>
      )}

      {(tipo === 'talheres' || tipo === 'neutro') && (
        <View style={{ width: 20, height: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', gap: 1.4 }}>
              <View style={{ width: 1.4, height: 5, backgroundColor: cor, borderRadius: 1 }} />
              <View style={{ width: 1.4, height: 5, backgroundColor: cor, borderRadius: 1 }} />
              <View style={{ width: 1.4, height: 5, backgroundColor: cor, borderRadius: 1 }} />
            </View>
            <View style={{ width: 4.5, height: 1.6, backgroundColor: cor, borderRadius: 1 }} />
            <View style={{ width: 1.7, height: 8, backgroundColor: cor, borderRadius: 1 }} />
          </View>
          <View style={{ alignItems: 'center' }}>
            <View
              style={{
                width: 3.5,
                height: 7.5,
                backgroundColor: cor,
                borderTopLeftRadius: 3,
                borderTopRightRadius: 1,
              }}
            />
            <View style={{ width: 1.7, height: 7.5, backgroundColor: cor, borderRadius: 1 }} />
          </View>
        </View>
      )}

      {tipo === 'bebida' && (
        <View style={{ width: 20, height: 22, alignItems: 'center', justifyContent: 'flex-end' }}>
          <View
            style={{
              width: 1.7,
              height: 6.5,
              backgroundColor: cor,
              position: 'absolute',
              top: 1,
              right: 5,
              transform: [{ rotate: '18deg' }],
            }}
          />
          <View style={{ width: 14, height: 1.8, backgroundColor: cor, borderRadius: 1, marginBottom: 1 }} />
          <View
            style={{
              width: 11,
              height: 12,
              borderWidth: 1.6,
              borderColor: cor,
              borderBottomLeftRadius: 2.5,
              borderBottomRightRadius: 2.5,
            }}
          />
        </View>
      )}

      {tipo === 'doce' && (
        <View style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              borderWidth: 1.7,
              borderColor: cor,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: cor }} />
          </View>
        </View>
      )}
    </View>
  );
}

// UC04: o detalhe chega com o produto já conhecido (lista ou cadastro) e atualiza pela API.
// "Vendidos em…" (indicadores) volta quando esse UC for feito.
export default function DetalhesProdutos({ produto: produtoInicial, onVoltar, onEditar, onArquivado }) {
  const [fontesCarregadas] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const { requisitar } = useSessao();
  const tema = useTema();
  const styles = useEstilos();

  const [produto, setProduto] = useState(produtoInicial);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [tentativa, setTentativa] = useState(0);
  const [modalEstoqueVisivel, setModalEstoqueVisivel] = useState(false);
  const [salvandoEstoque, setSalvandoEstoque] = useState(false);
  const [erroEstoque, setErroEstoque] = useState(null);

  const produtoId = produtoInicial?.id;
  const nomeCategoriaInicial = produtoInicial?.categoria ?? null;
  const categoriaIdInicial = produtoInicial?.categoriaId ?? null;

  useEffect(() => {
    if (!produtoId) return undefined;
    let ativa = true;
    setCarregando(true);
    setErro(null);
    buscarProduto(requisitar, produtoId)
      .then((resposta) => {
        if (!ativa) return;
        const mesmaCategoria = resposta.categoriaId === categoriaIdInicial;
        setProduto(paraProdutoDasTelas(resposta, mesmaCategoria ? nomeCategoriaInicial : null));
      })
      .catch((falha) => {
        if (ativa) setErro(falha.status === 404 ? 'Erro! Produto não encontrado.' : falha.message);
      })
      .finally(() => {
        if (ativa) setCarregando(false);
      });
    return () => {
      ativa = false;
    };
  }, [produtoId, categoriaIdInicial, nomeCategoriaInicial, requisitar, tentativa]);

  if (!produto) {
    return null;
  }

  const fontRegular = fontesCarregadas ? 'PlusJakartaSans_400Regular' : undefined;
  const fontMedium = fontesCarregadas ? 'PlusJakartaSans_500Medium' : undefined;
  const fontSemiBold = fontesCarregadas ? 'PlusJakartaSans_600SemiBold' : undefined;
  const fontBold = fontesCarregadas ? 'PlusJakartaSans_700Bold' : undefined;

  const tipoIcone = obterTipoIcone(produto);
  const [fundoHero, corHero] = tema.categoria[PALETA_HERO[tipoIcone] || 'outros'];
  const paleta = { fundo: fundoHero, cor: corHero };
  const categoriaExibicao = produto.categoria || (produto.categoriaId ? 'Categoria' : 'Sem categoria');

  const estoque = estadoEstoque(produto.quantidade);
  const limiteMinimo = produto.quantidade?.limiteMinimo ?? null;
  const possuiSaldo = estoque.saldo !== null && estoque.saldo !== undefined;
  const estoqueEmAlerta = estoque.tipo === 'semEstoque' || estoque.tipo === 'baixo';

  let badgeTexto = 'Sem controle';
  let badgeCor = tema.tintaSuave;
  if (estoque.tipo === 'desconhecido') {
    badgeTexto = 'Saldo desconhecido';
  } else if (estoque.tipo === 'semEstoque') {
    badgeTexto = 'Sem estoque';
    badgeCor = tema.textoErro;
  } else if (possuiSaldo) {
    badgeTexto = `Restam ${formatarSaldo(estoque.saldo)}`;
    badgeCor = estoqueEmAlerta ? tema.textoErro : tema.link;
  }

  let rodapeEstoque = 'Ajustar · sem controle ativo';
  if (estoque.tipo === 'desconhecido') {
    rodapeEstoque = 'Ajustar · saldo não informado';
  } else if (possuiSaldo) {
    rodapeEstoque =
      limiteMinimo !== null ? `Ajustar · aviso em ${formatarSaldo(limiteMinimo)}` : 'Ajustar estoque';
  }

  async function confirmarAjusteEstoque({ novoEstoque }) {
    if (salvandoEstoque) return;
    setSalvandoEstoque(true);
    setErroEstoque(null);
    try {
      const resposta = await ajustarQuantidadeProduto(requisitar, produto.id, novoEstoque);
      const mesmaCategoria = resposta.categoriaId === produto.categoriaId;
      setProduto(paraProdutoDasTelas(resposta, mesmaCategoria ? produto.categoria : null));
      setModalEstoqueVisivel(false);
    } catch (falha) {
      setErroEstoque(falha.message || 'Não foi possível atualizar o estoque.');
    } finally {
      setSalvandoEstoque(false);
    }
  }

  const possuiCusto = produto.custo !== null && produto.custo !== undefined;
  const diferenca = possuiCusto ? Number(produto.preco) - Number(produto.custo) : null;
  const percentual =
    possuiCusto && Number(produto.preco) > 0
      ? Math.round((diferenca / Number(produto.preco)) * 100)
      : 0;

  // CA4: campos opcionais ausentes aparecem como "Não informado"
  const informacoes = [
    { rotulo: 'Diferenciador', valor: textoOuNaoInformado(produto.diferenciador) },
    { rotulo: 'Descrição', valor: textoOuNaoInformado(produto.descricao) },
    { rotulo: 'Custo', valor: possuiCusto ? formatarPreco(produto.custo) : NAO_INFORMADO },
    { rotulo: 'Validade', valor: textoOuNaoInformado(produto.validade) },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
      >
        {/* Barra superior com voltar e editar (edição é o UC05) */}
        <View style={styles.topo}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.botaoCircular}
            onPress={onVoltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <IconeVoltar cor={tema.tinta} />
          </TouchableOpacity>

          {/* UC05: edita a versão mais recente carregada (arquivado também, ex.: trocar categoria) */}
          {onEditar ? (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.botaoCircular}
              onPress={() => onEditar(produto)}
              accessibilityRole="button"
              accessibilityLabel="Editar produto"
            >
              <IconeEditar cor={tema.tinta} />
            </TouchableOpacity>
          ) : null}
        </View>

        {erro ? (
          <View style={styles.cardErro}>
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.cardErroTexto, fontMedium ? { fontFamily: fontMedium } : null]}
            >
              {erro}
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.botaoTentar}
              onPress={() => setTentativa((atual) => atual + 1)}
              accessibilityRole="button"
            >
              <Text style={[styles.botaoTentarTexto, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
                Tentar de novo
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Banner visual do produto */}
        <View style={[styles.heroCard, { backgroundColor: paleta.fundo }]}>
          <View style={styles.heroBadge}>
            {carregando ? (
              <ActivityIndicator size="small" color={badgeCor} accessibilityLabel="Atualizando produto" />
            ) : (
              <Text
                style={[
                  styles.heroBadgeTexto,
                  { color: badgeCor },
                  fontSemiBold ? { fontFamily: fontSemiBold } : null,
                ]}
              >
                {badgeTexto}
              </Text>
            )}
          </View>

          <View style={styles.heroIconeCentral}>
            <DesenhoProduto tipo={tipoIcone} cor={paleta.cor} escala={2.35} />
          </View>

          <View style={styles.heroWatermark} pointerEvents="none">
            <DesenhoProduto tipo={tipoIcone} cor={paleta.cor} escala={5.4} />
          </View>
        </View>

        {/* Nome, categoria e preço */}
        <Text
          accessibilityRole="header"
          style={[styles.titulo, fontBold ? { fontFamily: fontBold } : null]}
        >
          {produto.nomeExibicao}
        </Text>

        <Text style={[styles.subtitulo, fontRegular ? { fontFamily: fontRegular } : null]}>
          {categoriaExibicao} ·{' '}
          <Text style={[styles.subtituloPreco, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
            {formatarPreco(produto.preco)}
          </Text>
          {produto.arquivado ? ' · Arquivado' : ''}
        </Text>

        {/* Card de estoque */}
        <View style={styles.metricasLinha}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.cardMetrica}
            onPress={() => {
              setErroEstoque(null);
              setModalEstoqueVisivel(true);
            }}
            disabled={carregando}
            accessibilityRole="button"
            accessibilityLabel="Ajustar estoque"
          >
            <Text style={[styles.metricaRotulo, fontMedium ? { fontFamily: fontMedium } : null]}>
              Em estoque
            </Text>

            <View style={styles.metricaValorLinha}>
              <Text
                style={[
                  styles.metricaNumero,
                  estoqueEmAlerta && styles.metricaNumeroAlerta,
                  fontBold ? { fontFamily: fontBold } : null,
                ]}
              >
                {possuiSaldo ? formatarSaldo(estoque.saldo) : '—'}
              </Text>
              {possuiSaldo && (
                <Text
                  style={[
                    styles.metricaUnidade,
                    estoqueEmAlerta && styles.metricaNumeroAlerta,
                    fontBold ? { fontFamily: fontBold } : null,
                  ]}
                >
                  un.
                </Text>
              )}
            </View>

            <Text style={[styles.metricaAcaoVerde, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
              {rodapeEstoque}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Card lilás de preço - custo */}
        <View style={styles.cardMargem}>
          <Text style={[styles.cardMargemRotulo, fontSemiBold ? { fontFamily: fontSemiBold } : null]}>
            Preço – custo · estimado
          </Text>

          <Text style={[styles.cardMargemValor, fontBold ? { fontFamily: fontBold } : null]}>
            {possuiCusto
              ? `${formatarPreco(diferenca)} por unidade (${percentual}%)`
              : 'Custo ainda não informado'}
          </Text>

          <Text style={[styles.cardMargemDescricao, fontRegular ? { fontFamily: fontRegular } : null]}>
            {possuiCusto
              ? `Custo informado: ${formatarPreco(produto.custo)}. Não inclui outras despesas, então não é lucro.`
              : 'Informe o custo do produto para visualizar a diferença estimada entre preço e custo.'}
          </Text>
        </View>

        {/* Demais dados do cadastro */}
        <View style={styles.cardInformacoes}>
          {informacoes.map((item, index) => (
            <View
              key={item.rotulo}
              style={[styles.informacaoLinha, index > 0 && styles.informacaoDivisor]}
            >
              <Text style={[styles.informacaoRotulo, fontMedium ? { fontFamily: fontMedium } : null]}>
                {item.rotulo}
              </Text>
              <Text
                style={[
                  styles.informacaoValor,
                  item.valor === NAO_INFORMADO && styles.informacaoAusente,
                  fontSemiBold ? { fontFamily: fontSemiBold } : null,
                ]}
              >
                {item.valor}
              </Text>
            </View>
          ))}
        </View>

        {/* Aviso informativo inferior */}
        <View style={styles.cardAviso}>
          <IconeInfo cor={tema.info[1]} />
          <Text style={[styles.cardAvisoTexto, fontMedium ? { fontFamily: fontMedium } : null]}>
            Mudar o preço vale para as próximas vendas. As vendas já registradas guardam o preço da época.
          </Text>
        </View>

        <CartaoArquivar
          produto={produto}
          onArquivado={onArquivado}
          fontes={{ regular: fontRegular, semiBold: fontSemiBold }}
        />
      </ScrollView>

      <AjustarEstoque
        visivel={modalEstoqueVisivel}
        produto={produto}
        salvando={salvandoEstoque}
        erro={erroEstoque}
        onFechar={() => setModalEstoqueVisivel(false)}
        onConfirmar={confirmarAjusteEstoque}
        fontRegular={fontRegular}
        fontMedium={fontMedium}
        fontSemiBold={fontSemiBold}
        fontBold={fontBold}
      />
    </SafeAreaView>
  );
}

// UC06: sem protótipo no Figma; segue a confirmação em dois passos de "Excluir categoria" (CategoriaFormulario)
function CartaoArquivar({ produto, onArquivado, fontes }) {
  const { requisitar } = useSessao();
  const tema = useTema();
  const styles = useEstilos();
  const [confirmando, setConfirmando] = useState(false);
  const [arquivando, setArquivando] = useState(false);
  const [erro, setErro] = useState(null);
  // RT03: mesma chave ao repetir após falha de rede; nova chave a cada nova confirmação
  const chave = useRef(null);

  const textoRegular = fontes.regular ? { fontFamily: fontes.regular } : null;
  const textoSemiBold = fontes.semiBold ? { fontFamily: fontes.semiBold } : null;

  if (produto.arquivado) {
    return (
      <View style={styles.cardArquivar}>
        <Text style={[styles.tituloArquivar, textoSemiBold]}>Produto arquivado</Text>
        <Text style={[styles.textoArquivar, textoRegular]}>
          Não aparece na lista nem em novas vendas. As vendas e encomendas já registradas continuam no histórico.
        </Text>
      </View>
    );
  }

  if (!onArquivado) {
    return null;
  }

  function pedirConfirmacao() {
    chave.current = novaChaveOperacao();
    setErro(null);
    setConfirmando(true);
  }

  async function arquivar() {
    if (arquivando) return;
    setArquivando(true);
    setErro(null);
    try {
      await arquivarProduto(requisitar, produto, chave.current);
      onArquivado(produto);
    } catch (falha) {
      // Sem resposta do servidor: a confirmação continua aberta e a mesma chave torna a repetição segura
      if (falha.status === undefined) {
        setErro(`${falha.message} Tente de novo.`);
      } else {
        setErro(falha.message);
        setConfirmando(false);
      }
      setArquivando(false);
    }
  }

  return (
    <View style={styles.cardArquivar}>
      <Text style={[styles.tituloArquivar, textoSemiBold]}>Arquivar produto</Text>
      {confirmando ? (
        <>
          <Text style={[styles.textoArquivar, textoRegular]}>
            {`Arquivar “${produto.nomeExibicao || produto.nome}”? Ele sai da lista e de novas vendas.`}
          </Text>
          <View style={styles.linhaConfirmacao}>
            <TouchableOpacity
              style={[styles.botaoSecundario, styles.flex1]}
              onPress={() => setConfirmando(false)}
              disabled={arquivando}
              accessibilityRole="button"
            >
              <Text style={[styles.botaoSecundarioTexto, textoSemiBold]}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.botaoPerigo, styles.flex1, arquivando && styles.botaoOcupado]}
              onPress={arquivar}
              disabled={arquivando}
              accessibilityRole="button"
              accessibilityState={{ disabled: arquivando, busy: arquivando }}
            >
              {arquivando ? <ActivityIndicator color={tema.erro[0]} style={styles.indicador} /> : null}
              <Text style={[styles.botaoPerigoTexto, textoSemiBold]}>
                {arquivando ? 'Arquivando…' : 'Arquivar'}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          <Text style={[styles.textoArquivar, textoRegular]}>
            Some da lista e de novas vendas. As vendas e encomendas já registradas continuam no histórico.
          </Text>
          <TouchableOpacity style={styles.botaoSecundario} onPress={pedirConfirmacao} accessibilityRole="button">
            <Text style={[styles.botaoSecundarioTexto, styles.textoPerigo, textoSemiBold]}>Arquivar produto</Text>
          </TouchableOpacity>
        </>
      )}
      {erro ? (
        <Text style={[styles.textoArquivar, styles.textoPerigo, textoRegular]} accessibilityLiveRegion="polite">
          {erro}
        </Text>
      ) : null}
    </View>
  );
}

// Cores do V4 (ProdutoDetalhe.png / EscuroProdutoDetalhe.png): cards em superfície sem sombra,
// "Preço − custo" em lavanda nos dois temas, aviso em "info", alertas no par semântico de erro.
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tema.fundo,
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
    marginBottom: 16,
  },
  botaoCircular: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: tema.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    height: 186,
    borderRadius: 24,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  heroBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: tema.superficie,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroBadgeTexto: {
    fontSize: 12,
    fontWeight: '600',
  },
  heroIconeCentral: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroWatermark: {
    position: 'absolute',
    right: 26,
    bottom: 18,
    opacity: 0.14,
  },
  titulo: {
    fontSize: 27,
    fontWeight: '700',
    color: tema.tinta,
    letterSpacing: -0.5,
  },
  subtitulo: {
    fontSize: 15,
    color: tema.tintaSuave,
    marginTop: 4,
    marginBottom: 20,
  },
  subtituloPreco: {
    color: tema.tinta,
    fontWeight: '600',
  },
  metricasLinha: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  cardMetrica: {
    flex: 1,
    backgroundColor: tema.superficie,
    borderRadius: 22,
    padding: 16,
  },
  metricaRotulo: {
    fontSize: 12.5,
    fontWeight: '500',
    color: tema.tintaSuave,
  },
  metricaValorLinha: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 8,
    marginBottom: 10,
  },
  metricaNumero: {
    fontSize: 31,
    fontWeight: '700',
    color: tema.tinta,
    letterSpacing: -0.6,
  },
  metricaNumeroAlerta: {
    color: tema.textoErro,
  },
  metricaUnidade: {
    fontSize: 13,
    fontWeight: '700',
    color: tema.tinta,
  },
  metricaAcaoVerde: {
    fontSize: 12,
    fontWeight: '600',
    color: tema.link,
  },
  metricaRodapeCinza: {
    fontSize: 12,
    color: tema.tintaSuave,
  },
  cardMargem: {
    backgroundColor: marca.lavanda,
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
  },
  cardMargemRotulo: {
    fontSize: 12.5,
    fontWeight: '600',
    color: marca.lavandaTexto,
  },
  cardMargemValor: {
    fontSize: 18,
    fontWeight: '700',
    color: marca.lavandaTexto,
    marginTop: 6,
    marginBottom: 6,
  },
  cardMargemDescricao: {
    fontSize: 12.5,
    lineHeight: 18,
    color: marca.lavandaTexto,
  },
  cardErro: {
    backgroundColor: tema.erro[0],
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    alignItems: 'flex-start',
    gap: 10,
  },
  cardErroTexto: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: tema.erro[1],
  },
  botaoTentar: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: tema.superficie,
    justifyContent: 'center',
  },
  botaoTentarTexto: {
    fontSize: 13,
    fontWeight: '600',
    color: tema.tinta,
  },
  cardInformacoes: {
    backgroundColor: tema.superficie,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginBottom: 14,
  },
  informacaoLinha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 16,
    paddingVertical: 12,
  },
  informacaoDivisor: {
    borderTopWidth: 1,
    borderTopColor: tema.linha,
  },
  informacaoRotulo: {
    fontSize: 13,
    fontWeight: '500',
    color: tema.tintaSuave,
  },
  informacaoValor: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
    color: tema.tinta,
  },
  informacaoAusente: {
    color: tema.tintaFraca,
    fontWeight: '500',
  },
  cardAviso: {
    backgroundColor: tema.info[0],
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  cardAvisoTexto: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
    color: tema.info[1],
  },
  // Mesmos estilos do card "Excluir categoria" (CategoriaFormulario)
  cardArquivar: {
    backgroundColor: tema.superficie,
    borderRadius: 20,
    padding: 16,
    gap: 10,
    marginTop: 12,
  },
  tituloArquivar: {
    fontSize: 14,
    fontWeight: '600',
    color: tema.tinta,
  },
  textoArquivar: {
    fontSize: 12,
    lineHeight: 18,
    color: tema.tintaSuave,
  },
  linhaConfirmacao: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  botaoSecundario: {
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: tema.elevada,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  botaoSecundarioTexto: {
    fontSize: 13,
    fontWeight: '600',
    color: tema.tinta,
  },
  textoPerigo: {
    color: tema.textoErro,
  },
  botaoPerigo: {
    flexDirection: 'row',
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: tema.erro[1],
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoPerigoTexto: {
    fontSize: 13,
    fontWeight: '600',
    color: tema.erro[0],
  },
  botaoOcupado: {
    opacity: 0.7,
  },
  indicador: {
    marginRight: 10,
  },
}));
