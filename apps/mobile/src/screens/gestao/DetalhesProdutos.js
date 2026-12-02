import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { espaco, grade, marca, medida, numero, raio, tipo } from '../../../theme';
import { useSessao } from '../../auth/ProvedorSessao';
import { Esqueleto, TituloSecao } from '../../components/Blocos';
import { Selo } from '../../components/Controles';
import { MidiaProduto } from '../../components/Midia';
import { Entrada } from '../../components/Movimento';
import { BotaoIcone, CabecalhoV4, CartaoV4, FolhaV4, LinhaV4, NotaV4 } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { ajustarQuantidadeProduto, arquivarProduto, buscarProduto, novaChaveOperacao } from '../../services/produtos';
import { dataDoNegocio, mesDoRelatorio } from '../../services/relatorios';
import { formatarPreco } from '../../utils/dinheiro';
import {
  NAO_INFORMADO,
  estadoEstoque,
  formatarSaldo,
  paraProdutoDasTelas,
  textoOuNaoInformado,
} from '../../utils/produtoExibicao';
import { Botao } from '../acesso/componentes';
import AjustarEstoque from './AjustarEstoque';
import { salvarMovimentoEstoqueOffline, guardarCatalogo } from '../../offline/banco';
import { podeEnfileirarVenda } from '../../offline/logica';

const mesCurto = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' });
const LIMITE_PAGINAS_VENDIDOS = 5;

/** Unidades vendidas do produto no mês (vendas válidas, itens somados). null = indisponível. */
async function unidadesVendidasNoMes(requisitar, produtoId, fuso, sinal) {
  const { de, ate } = mesDoRelatorio(dataDoNegocio(fuso), 0);
  const parametros = new URLSearchParams({ produtoId, de, ate, situacao: 'VALIDA', incluirItens: 'true', tamanho: '100' });
  let unidades = 0;
  let vendas = 0;
  for (let pagina = 0; pagina < LIMITE_PAGINAS_VENDIDOS; pagina += 1) {
    parametros.set('pagina', String(pagina));
    const resposta = await requisitar(`/api/vendas?${parametros}`, { sinal });
    for (const venda of resposta?.registros ?? []) {
      vendas += 1;
      for (const item of venda.itens ?? []) {
        if (item.produtoId === produtoId) unidades += Number(item.quantidade) || 0;
      }
    }
    if (pagina + 1 >= (resposta?.totalPaginas ?? 0)) return { unidades, vendas, completo: true, de };
  }
  return { unidades, vendas, completo: false, de };
}

function Metrica({ rotulo, valor, unidade, rodape, alerta, onPress, rotuloAcessivel, carregando }) {
  const tema = useTema();
  const styles = useEstilos();
  const corValor = alerta ? tema.textoErro : tema.tinta;
  const conteudo = (
    <>
      <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaSuave }]}>{rotulo}</Text>
      {carregando ? <Esqueleto altura={tipo.titulo.lineHeight} largura="60%" arredondado={raio.r12} style={styles.metricaValor} /> : (
        <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}
          style={[tipo.titulo, numero, styles.metricaValor, { color: corValor }]}>
          {valor}
          {unidade ? <Text style={tipo.corpoForte}> {unidade}</Text> : null}
        </Text>
      )}
      {rodape ? <Text numberOfLines={2} style={[tipo.apoioForte, { color: onPress ? tema.link : tema.tintaFraca }]}>{rodape}</Text> : null}
    </>
  );
  return onPress ? (
    <Tocavel accessibilityRole="button" accessibilityLabel={rotuloAcessivel} onPress={onPress} style={[styles.metrica, { backgroundColor: tema.superficie }]}>
      {conteudo}
    </Tocavel>
  ) : <View accessible accessibilityLabel={rotuloAcessivel} style={[styles.metrica, { backgroundColor: tema.superficie }]}>{conteudo}</View>;
}

export default function DetalhesProdutos({ produto: produtoInicial, iniciarAjuste, onFecharAjuste, onVoltar, onEditar, onArquivado }) {
  const { requisitar, conta } = useSessao();
  const tema = useTema();
  const styles = useEstilos();
  const { width } = useWindowDimensions();
  const { bottom, left, right } = useSafeAreaInsets();

  const [produto, setProduto] = useState(produtoInicial);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [tentativa, setTentativa] = useState(0);
  const [modalEstoqueVisivel, setModalEstoqueVisivel] = useState(Boolean(iniciarAjuste));
  const [salvandoEstoque, setSalvandoEstoque] = useState(false);
  const [erroEstoque, setErroEstoque] = useState(null);
  const [estoquePendente, setEstoquePendente] = useState(false);
  const [vendidos, setVendidos] = useState(undefined);
  const [arquivando, setArquivando] = useState(false);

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
        guardarCatalogo(conta?.contaId, [resposta]).catch(() => {});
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
  }, [produtoId, categoriaIdInicial, nomeCategoriaInicial, requisitar, tentativa, conta?.contaId]);

  // Vendidos no mês: consulta do histórico filtrada pelo produto (vendas válidas).
  useEffect(() => {
    if (!produtoId) return undefined;
    const controle = new AbortController();
    unidadesVendidasNoMes(requisitar, produtoId, conta?.fusoHorario, controle.signal)
      .then((resultado) => { if (!controle.signal.aborted) setVendidos(resultado); })
      .catch(() => { if (!controle.signal.aborted) setVendidos(null); });
    return () => controle.abort();
  }, [produtoId, requisitar, conta?.fusoHorario, tentativa]);

  if (!produto) {
    return null;
  }

  const categoriaExibicao = produto.categoria || (produto.categoriaId ? 'Categoria' : 'Sem categoria');
  const estoque = estadoEstoque(produto.quantidade);
  const limiteMinimo = produto.quantidade?.limiteMinimo ?? null;
  const possuiSaldo = estoque.saldo !== null && estoque.saldo !== undefined;
  const estoqueEmAlerta = estoque.tipo === 'semEstoque' || estoque.tipo === 'baixo';

  let seloHero = 'Sem controle';
  if (estoque.tipo === 'desconhecido') seloHero = 'Saldo desconhecido';
  else if (estoque.tipo === 'semEstoque') seloHero = 'Sem estoque';
  else if (possuiSaldo) seloHero = `Restam ${formatarSaldo(estoque.saldo)}`;

  let rodapeEstoque = 'Ajustar · sem controle ativo';
  if (estoque.tipo === 'desconhecido') {
    rodapeEstoque = 'Ajustar · saldo não informado';
  } else if (possuiSaldo) {
    rodapeEstoque = limiteMinimo !== null ? `Ajustar · aviso em ${formatarSaldo(limiteMinimo)}` : 'Ajustar estoque';
  }

  async function confirmarAjusteEstoque({ novoEstoque }) {
    if (salvandoEstoque) return;
    setSalvandoEstoque(true);
    setErroEstoque(null);
    try {
      const resposta = await ajustarQuantidadeProduto(requisitar, produto.id, novoEstoque);
      const mesmaCategoria = resposta.categoriaId === produto.categoriaId;
      setProduto(paraProdutoDasTelas(resposta, mesmaCategoria ? produto.categoria : null));
      await guardarCatalogo(conta?.contaId, [resposta]).catch(() => {});
      setEstoquePendente(false);
      fecharAjusteEstoque();
    } catch (falha) {
      if (podeEnfileirarVenda(falha) && produto.quantidade?.saldo != null) {
        const delta = Number(novoEstoque) - Number(produto.quantidade.saldo);
        try {
          if (delta !== 0) await salvarMovimentoEstoqueOffline({
            id: novaChaveOperacao(), contaId: conta?.contaId, produtoId: produto.id, delta, produto: produtoInicial,
          });
          setProduto((atual) => ({ ...atual, quantidade: { ...atual.quantidade, saldo: String(novoEstoque) } }));
          setEstoquePendente(true);
          fecharAjusteEstoque();
        } catch (erroLocal) {
          setErroEstoque(`O ajuste não foi salvo neste aparelho. ${erroLocal.message}`);
        }
      } else setErroEstoque(falha.message || 'Não foi possível atualizar o estoque.');
    } finally {
      setSalvandoEstoque(false);
    }
  }

  function abrirAjusteEstoque() {
    setErroEstoque(null);
    setModalEstoqueVisivel(true);
  }

  function fecharAjusteEstoque() {
    setModalEstoqueVisivel(false);
    onFecharAjuste?.();
  }

  const possuiCusto = produto.custo !== null && produto.custo !== undefined;
  const diferenca = possuiCusto ? Number(produto.preco) - Number(produto.custo) : null;
  const percentual = possuiCusto && Number(produto.preco) > 0 ? Math.round((diferenca / Number(produto.preco)) * 100) : 0;

  // CA4: campos opcionais ausentes aparecem como "Não informado"
  const informacoes = [
    { rotulo: 'Diferenciador', valor: textoOuNaoInformado(produto.diferenciador) },
    { rotulo: 'Descrição', valor: textoOuNaoInformado(produto.descricao) },
    { rotulo: 'Custo', valor: possuiCusto ? formatarPreco(produto.custo) : NAO_INFORMADO },
    { rotulo: 'Validade', valor: textoOuNaoInformado(produto.validade) },
  ];

  const mesVendidos = vendidos?.de ? mesCurto.format(new Date(`${vendidos.de}T00:00:00Z`)).replace('.', '') : 'no mês';
  const valorVendidos = vendidos == null ? '—' : formatarSaldo(vendidos.unidades);
  const rodapeVendidos = vendidos == null ? (vendidos === null ? 'Histórico indisponível' : null)
    : `em ${vendidos.vendas}${vendidos.completo ? '' : '+'} ${vendidos.vendas === 1 ? 'venda' : 'vendas'}`;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.conteudo, { paddingBottom: Math.max(bottom, espaco.x6) }]} showsVerticalScrollIndicator={false}>
        <CabecalhoV4 tema={tema} onVoltar={onVoltar}
          direita={onEditar ? <BotaoIcone nome="edit" rotulo="Editar produto" tema={tema} onPress={() => onEditar(produto)} /> : <View style={styles.espaco} />} />

        {erro ? (
          <View style={styles.bloco}>
            <NotaV4 tema={tema} cor={tema.erro} icone="alert">{erro}</NotaV4>
            <Botao variante="secundario" tamanho="medio" icone="sync" onPress={() => setTentativa((atual) => atual + 1)}>Tentar de novo</Botao>
          </View>
        ) : null}

        <Entrada style={styles.bloco}>
          <MidiaProduto variante="hero" nome={produto.nomeExibicao} categoria={produto.categoria} corCard={produto.corCard}
            tamanho={width - left - right - grade.margem * 2} altura={medida.midiaHero} esgotado={estoque.tipo === 'semEstoque'}>
            <View style={styles.seloHero}>
              <Selo grande texto={carregando ? 'Atualizando…' : seloHero}
                cor={[tema.superficie, estoqueEmAlerta ? tema.textoErro : tema.tinta]} />
            </View>
          </MidiaProduto>
        </Entrada>

        <Entrada indice={1} style={styles.titulo}>
          <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>{produto.nomeExibicao}</Text>
          <Text style={[tipo.corpo, styles.subtitulo, { color: tema.tintaSuave }]}>
            {categoriaExibicao} · <Text style={[tipo.corpoForte, numero, { color: tema.tinta }]}>{formatarPreco(produto.preco)}</Text>
            {produto.arquivado ? ' · Arquivado' : ''}
          </Text>
        </Entrada>

        <Entrada indice={2} style={styles.metricas}>
          <Metrica rotulo="Em estoque" valor={possuiSaldo ? formatarSaldo(estoque.saldo) : '—'} unidade={possuiSaldo ? 'un.' : null}
            alerta={estoqueEmAlerta} rodape={rodapeEstoque} onPress={carregando ? undefined : abrirAjusteEstoque}
            rotuloAcessivel={`Em estoque: ${possuiSaldo ? `${formatarSaldo(estoque.saldo)} unidades` : 'não informado'}. Ajustar estoque`} />
          <Metrica rotulo={`Vendidos em ${mesVendidos}`} valor={valorVendidos} unidade={vendidos ? 'un.' : null}
            carregando={vendidos === undefined} rodape={rodapeVendidos}
            rotuloAcessivel={`Vendidos em ${mesVendidos}: ${vendidos ? `${valorVendidos} unidades` : 'indisponível'}`} />
        </Entrada>
        {estoquePendente ? <NotaV4 tema={tema} cor={tema.atencao} icone="sync">
          Estoque atualizado neste aparelho. A movimentação ainda aguarda confirmação do servidor.
        </NotaV4> : null}

        <Entrada indice={3} style={[styles.margem, { backgroundColor: marca.lavanda }]}>
          <Text style={[tipo.apoioForte, { color: marca.lavandaTexto }]}>Preço − custo · estimado</Text>
          <Text style={[tipo.secao, numero, { color: marca.lavandaTexto }]}>
            {possuiCusto ? `${formatarPreco(diferenca)} por unidade (${percentual}%)` : 'Custo ainda não informado'}
          </Text>
          <Text style={[tipo.apoio, { color: marca.lavandaTexto }]}>
            {possuiCusto
              ? `Custo informado: ${formatarPreco(produto.custo)}. Não inclui outras despesas, então não é lucro.`
              : 'Informe o custo do produto para ver a diferença estimada entre preço e custo.'}
          </Text>
        </Entrada>

        <View style={styles.bloco}>
          <NotaV4 tema={tema}>Mudar o preço vale para as próximas vendas. As vendas já registradas guardam o preço da época.</NotaV4>
        </View>

        <TituloSecao titulo="Detalhes" />
        <CartaoV4 tema={tema}>
          {informacoes.map((item, index) => (
            <LinhaV4 key={item.rotulo} tema={tema} divisoria={index > 0} rotulo={item.rotulo}
              direita={<Text numberOfLines={2} style={[tipo.corpo, styles.valorInfo,
                { color: item.valor === NAO_INFORMADO ? tema.tintaFraca : tema.tinta }]}>{item.valor}</Text>} />
          ))}
        </CartaoV4>

        <TituloSecao titulo="Ações" />
        <CartaoV4 tema={tema}>
          {onEditar && <LinhaV4 tema={tema} icone="edit" rotulo="Editar produto" onPress={() => onEditar(produto)} />}
          <LinhaV4 tema={tema} divisoria={Boolean(onEditar)} icone="box" rotulo="Ajustar estoque" detalhe="Entrada, perda ou contagem"
            onPress={carregando || erro ? undefined : abrirAjusteEstoque} />
          <LinhaV4 tema={tema} divisoria icone="list" rotulo="Ver vendas deste produto"
            onPress={() => router.push({ pathname: '/historico', params: { produtoId: produto.id, produtoNome: produto.nomeExibicao } })} />
          {produto.arquivado ? (
            <LinhaV4 tema={tema} divisoria icone="archive" rotulo="Produto arquivado"
              detalhe="Não aparece na lista nem em novas vendas; o histórico continua" linhasDetalhe={2} />
          ) : onArquivado ? (
            <LinhaV4 tema={tema} divisoria risco icone="archive" rotulo="Arquivar produto"
              detalhe="Some do Vender; as vendas antigas continuam" onPress={() => setArquivando(true)} />
          ) : null}
        </CartaoV4>
      </ScrollView>

      <AjustarEstoque
        visivel={modalEstoqueVisivel && !carregando && !erro}
        produto={produto}
        salvando={salvandoEstoque}
        erro={erroEstoque}
        onFechar={fecharAjusteEstoque}
        onConfirmar={confirmarAjusteEstoque}
      />
      {onArquivado && (
        <ConfirmarArquivamento produto={produto} visivel={arquivando} onFechar={() => setArquivando(false)} onArquivado={onArquivado} />
      )}
    </View>
  );
}

// UC06: arquivar com confirmação em folha e botão de risco (regra de UX writing).
function ConfirmarArquivamento({ produto, visivel, onFechar, onArquivado }) {
  const { requisitar } = useSessao();
  const tema = useTema();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  // RT03: mesma chave ao repetir após falha de rede; nova chave a cada nova confirmação
  const chave = useRef(null);

  const [visivelAnterior, definirVisivelAnterior] = useState(visivel);
  if (visivel !== visivelAnterior) {
    definirVisivelAnterior(visivel);
    if (visivel) setErro(null);
  }
  useEffect(() => {
    if (visivel) chave.current = novaChaveOperacao();
  }, [visivel]);

  async function arquivar() {
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      await arquivarProduto(requisitar, produto, chave.current);
      onArquivado(produto);
    } catch (falha) {
      // Sem resposta do servidor: a confirmação continua aberta e a mesma chave torna a repetição segura
      setErro(falha.status === undefined ? `${falha.message} Tente de novo.` : falha.message);
      if (falha.status !== undefined) chave.current = novaChaveOperacao();
      setEnviando(false);
    }
  }

  return (
    <FolhaV4 visivel={visivel} onFechar={onFechar} bloqueada={enviando}
      titulo={`Arquivar “${produto.nomeExibicao || produto.nome}”?`}
      subtitulo="Ele sai da lista e de novas vendas. As vendas e encomendas já registradas continuam no histórico."
      rodape={(
        <>
          <Botao variante="risco" icone="archive" carregando={enviando} onPress={arquivar}>Arquivar produto</Botao>
          <Botao variante="texto" desabilitado={enviando} onPress={onFechar}>Manter produto</Botao>
        </>
      )}>
      {erro ? <NotaV4 tema={tema} cor={tema.erro} icone="alert">{erro}</NotaV4> : (
        <NotaV4 tema={tema} cor={tema.sucesso} icone="check">Dá para editar o produto depois, mesmo arquivado.</NotaV4>
      )}
    </FolhaV4>
  );
}

// ProdutoDetalhe.png / EscuroProdutoDetalhe.png: cards em superfície, "Preço − custo" em lavanda nos dois temas.
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: { flex: 1, backgroundColor: tema.fundo },
  conteudo: { paddingHorizontal: grade.margem },
  espaco: { width: medida.botaoIcone },
  bloco: { marginTop: espaco.x6, gap: espaco.x3 },
  seloHero: { position: 'absolute', left: espaco.x4, top: espaco.x4 },
  titulo: { marginTop: espaco.x6 },
  subtitulo: { marginTop: espaco.x1 },
  metricas: { flexDirection: 'row', gap: grade.gutter, marginTop: espaco.x6 },
  metrica: { flex: 1, minWidth: 0, borderRadius: raio.r28, padding: espaco.x4, gap: espaco.x1 },
  metricaValor: { marginVertical: espaco.x1 },
  margem: { marginTop: espaco.x4, borderRadius: raio.r28, padding: espaco.x4, gap: espaco.x1 },
  valorInfo: { flexShrink: 1, maxWidth: '60%', textAlign: 'right' },
}));
