// UC03 — Cadastrar produto e UC05 — Editar produto (ProdutoNovo.png · Novo / editar produto).
// Com a prop `produto` (formato das telas, com `versao`) a tela abre preenchida e salva a edição.
// Obrigatórios: nome e preço. Opcionais: custo, categoria, estoque e "Mais detalhes" (diferenciador, descrição, validade).
// "Controlar estoque" (UC08): no cadastro, a quantidade inicial é gravada logo após salvar o produto
// (PUT /quantidade). Aviso mínimo e bloqueio dependem da D03 e ficam desabilitados até a API aceitar.

import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { espaco, grade, medida, raio, tipo } from '../../theme';
import { useSessao } from '../auth/ProvedorSessao';
import { RodapeFixo } from '../components/Blocos';
import { FileiraChips, Interruptor, OpcaoRadio } from '../components/Controles';
import { MidiaProduto } from '../components/Midia';
import { Entrada, useTransicoes } from '../components/Movimento';
import { CabecalhoV4, NotaV4 } from '../components/TelaV4';
import { Tocavel } from '../components/Tocavel';
import { criarUseEstilos, useTema } from '../hooks/useTema';
import { useProtegerFormulario } from '../hooks/useProtegerFormulario';
import { listarCategorias } from '../services/categorias';
import { ajustarQuantidadeProduto, cadastrarProduto, editarProduto, novaChaveOperacao } from '../services/produtos';
import { formatarEntradaData, paraDataApi } from '../utils/data';
import { formatarEntradaDinheiro, paraDecimalApi } from '../utils/dinheiro';
import { estadoEstoque, formatarSaldo, paraFormularioProduto } from '../utils/produtoExibicao';
import { representacaoDoProduto, sugerirIcone } from '../utils/produtoIcone';
import { Botao, Campo, Icone } from './acesso/componentes';

const LIMITE_NOME = 60;
const LIMITE_DIFERENCIADOR = 100;
const LIMITE_DESCRICAO = 500;

const FORMULARIO_VAZIO = {
  nome: '',
  preco: '',
  custo: '',
  categoriaId: null,
  corCard: null,
  diferenciador: '',
  descricao: '',
  validade: '',
};

// Campos do ProblemDetail da API → campos do formulário
const CAMPOS_DA_API = {
  nome: 'nome',
  precoVenda: 'preco',
  custoUnitario: 'custo',
  categoriaId: 'categoria',
  corCard: 'corCard',
  diferenciador: 'diferenciador',
  descricao: 'descricao',
  validade: 'validade',
};

const CAMPOS_MAIS_DETALHES = ['diferenciador', 'descricao', 'validade'];

export default function NovoProdutoScreen({ produto: produtoEmEdicao = null, onVoltar, onProdutoSalvo, animarEntrada = false }) {
  const editando = Boolean(produtoEmEdicao);
  const { requisitar } = useSessao();
  const tema = useTema();
  const styles = useEstilos();
  const transicoes = useTransicoes();
  const [alturaRodape, definirAlturaRodape] = useState(0);

  const [formularioInicial] = useState(() =>
    editando ? paraFormularioProduto(produtoEmEdicao) : FORMULARIO_VAZIO
  );
  const [formulario, setFormulario] = useState(formularioInicial);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const estoqueAtual = editando ? estadoEstoque(produtoEmEdicao.quantidade) : null;
  const [estoque, setEstoque] = useState(() => ({
    controlar: editando ? estoqueAtual.saldo != null : false,
    quantidade: '',
  }));
  const liberarSaida = useProtegerFormulario({
    alterado: Object.keys(FORMULARIO_VAZIO).some((campo) => formulario[campo] !== formularioInicial[campo])
      || (!editando && estoque.controlar),
    ocupado: salvando,
  });
  // Na edição, "Mais detalhes" já abre se algum desses campos estiver preenchido
  const [maisDetalhes, setMaisDetalhes] = useState(() =>
    CAMPOS_MAIS_DETALHES.some((campo) => editando && produtoEmEdicao[campo])
  );
  const [avisoFoto, setAvisoFoto] = useState(false);
  const [categorias, setCategorias] = useState({ estado: 'carregando', lista: [] });

  const enviando = useRef(false);
  // RT03: mesma chave enquanto o conteúdo enviado não mudar (repetição após falha de rede é segura)
  const tentativa = useRef(null);

  const [buscaCategorias, setBuscaCategorias] = useState(0);

  useEffect(() => {
    let ativa = true;
    listarCategorias(requisitar)
      .then((lista) => {
        if (ativa) setCategorias({ estado: 'pronto', lista: lista || [] });
      })
      .catch(() => {
        if (ativa) setCategorias((atual) => ({ ...atual, estado: 'erro' }));
      });
    return () => {
      ativa = false;
    };
  }, [buscaCategorias, requisitar]);

  function carregarCategorias() {
    setCategorias((atual) => ({ ...atual, estado: 'carregando' }));
    setBuscaCategorias((atual) => atual + 1);
  }

  function alterar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }));
    setErros((atuais) => {
      const chaveErro = campo === 'categoriaId' ? 'categoria' : campo;
      if (!atuais[chaveErro]) return atuais;
      const { [chaveErro]: _removido, ...restantes } = atuais;
      return restantes;
    });
    setErroGeral(null);
  }

  function validarLocalmente() {
    const encontrados = {};
    if (!formulario.nome.trim()) encontrados.nome = 'Erro! O nome é obrigatório.';
    if (paraDecimalApi(formulario.preco) === null) encontrados.preco = 'Erro! O preço de venda é obrigatório.';
    if (paraDataApi(formulario.validade) === undefined) encontrados.validade = 'Erro! Informe a validade no formato DD/MM/AAAA.';
    if (!editando && estoque.controlar && estoque.quantidade.trim() === '') {
      encontrados.quantidade = 'Informe quantas unidades você tem agora.';
    }
    return encontrados;
  }

  function montarDados() {
    return {
      nome: formulario.nome.trim(),
      precoVenda: paraDecimalApi(formulario.preco),
      custoUnitario: paraDecimalApi(formulario.custo),
      categoriaId: formulario.categoriaId,
      diferenciador: formulario.diferenciador.trim() || null,
      descricao: formulario.descricao.trim() || null,
      validade: paraDataApi(formulario.validade),
      corCard: formulario.corCard,
    };
  }

  function exibirErrosDaApi(erro) {
    // Sem status = sem resposta do servidor (offline/timeout): repetir com a mesma chave é seguro
    if (erro.status === undefined) {
      setErroGeral(`${erro.message} Seus dados foram mantidos.`);
      return;
    }
    if (erro.status === 404) {
      // Na edição, o próprio produto pode não existir mais neste negócio
      if (editando && erro.message.includes('Produto')) {
        setErroGeral(erro.message);
        return;
      }
      // Única referência do cadastro que pode sumir: a categoria (ex.: excluída em outro aparelho)
      setErros({ categoria: erro.message });
      carregarCategorias();
      return;
    }
    const porCampo = {};
    Object.entries(erro.campos || {}).forEach(([campoApi, mensagem]) => {
      const campo = CAMPOS_DA_API[campoApi];
      if (campo) porCampo[campo] = mensagem;
    });
    if (Object.keys(porCampo).length === 0) {
      setErroGeral(erro.message);
      return;
    }
    setErros(porCampo);
    if (CAMPOS_MAIS_DETALHES.some((campo) => porCampo[campo])) setMaisDetalhes(true);
  }

  async function salvar() {
    if (enviando.current) return;

    const encontrados = validarLocalmente();
    if (Object.keys(encontrados).length > 0) {
      setErros(encontrados);
      if (encontrados.validade) setMaisDetalhes(true);
      return;
    }

    const dados = montarDados();
    // Só o cadastro usa identificador de operação; a edição é protegida pela versão (UC05 CA3)
    if (!editando) {
      const assinatura = JSON.stringify(dados);
      if (tentativa.current?.assinatura !== assinatura) {
        tentativa.current = { assinatura, chave: novaChaveOperacao() };
      }
    }

    enviando.current = true;
    Keyboard.dismiss();
    setSalvando(true);
    setErros({});
    setErroGeral(null);

    try {
      // Versão desatualizada (409) chega como erro geral e o preenchimento é mantido (RT07)
      let produto = editando
        ? await editarProduto(requisitar, produtoEmEdicao, dados)
        : await cadastrarProduto(requisitar, dados, tentativa.current.chave);
      tentativa.current = null;
      if (!editando && estoque.controlar) {
        // O produto já existe: se a quantidade falhar, ela pode ser ajustada no detalhe.
        produto = await ajustarQuantidadeProduto(requisitar, produto.id, Number(estoque.quantidade)).catch(() => produto);
      }
      const categoria = categorias.lista.find((item) => item.id === produto.categoriaId);
      if (onProdutoSalvo) liberarSaida();
      onProdutoSalvo?.(produto, categoria?.nome ?? null);
    } catch (erro) {
      exibirErrosDaApi(erro);
    } finally {
      enviando.current = false;
      setSalvando(false);
    }
  }

  const nomeExibido = formulario.nome.trim() || 'Nome do produto';
  const diferenciadorExibido = formulario.diferenciador.trim();
  const { palavra } = sugerirIcone(formulario.nome);
  const categoriaNome = categorias.lista.find((item) => item.id === formulario.categoriaId)?.nome ?? null;
  const representacaoAutomatica = representacaoDoProduto(formulario.nome, categoriaNome, tema);
  const opcoesCategoria = [
    ...categorias.lista.map((categoria) => ({ id: categoria.id, rotulo: categoria.nome })),
    { id: null, rotulo: 'Sem categoria' },
  ];

  return (
    <Entrada style={styles.container} desativada={!animarEntrada}>
    <View style={styles.container}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.conteudo, { paddingBottom: alturaRodape + espaco.x4 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <CabecalhoV4 titulo={editando ? 'Editar produto' : 'Novo produto'} tema={tema} onVoltar={onVoltar} desabilitado={salvando} />

          <Entrada style={[styles.previa, { backgroundColor: tema.superficie }]}>
            <MidiaProduto variante="previa" nome={formulario.nome} categoria={categoriaNome} corCard={formulario.corCard} tamanho={medida.midiaPrevia} />
            <View style={styles.flexivel}>
              <Text style={[tipo.corpoForte, { color: tema.tinta }]} numberOfLines={2}>
                {nomeExibido}
                {diferenciadorExibido ? <Text style={{ color: tema.tintaSuave }}>{` · ${diferenciadorExibido}`}</Text> : null}
              </Text>
              <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>
                {palavra ? `Ícone escolhido pela palavra “${palavra}”.` : 'O ícone é escolhido pelo nome do produto.'}
              </Text>
              <Tocavel accessibilityRole="button" onPress={() => setAvisoFoto(true)} style={styles.link} escala={false}>
                <Text style={[tipo.apoioForte, { color: tema.link }]}>Adicionar foto</Text>
              </Tocavel>
              {avisoFoto ? <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>Fotos ainda não podem ser salvas. Em breve!</Text> : null}
            </View>
          </Entrada>

          <View style={styles.campos}>
            <Campo
              rotulo="Nome"
              obrigatorio
              value={formulario.nome}
              onChangeText={(valor) => alterar('nome', valor)}
              placeholder="Ex.: Pastel de frango"
              maxLength={LIMITE_NOME}
              autoCapitalize="sentences"
              erro={erros.nome}
              ajuda={`${formulario.nome.length}/${LIMITE_NOME} · Aparece no card e no recibo`}
            />

            <View>
              <View style={styles.linhaValores}>
                <View style={styles.flexivel}>
                  <Campo rotulo="Preço" obrigatorio prefixo="R$" keyboardType="number-pad" placeholder="0,00"
                    value={formulario.preco} onChangeText={(texto) => alterar('preco', formatarEntradaDinheiro(texto))}
                    erro={erros.preco} />
                </View>
                <View style={styles.flexivel}>
                  <Campo rotulo="Custo" prefixo="R$" keyboardType="number-pad" placeholder="Opcional"
                    value={formulario.custo} onChangeText={(texto) => alterar('custo', formatarEntradaDinheiro(texto))}
                    erro={erros.custo} />
                </View>
              </View>
              <Text style={[tipo.apoio, styles.ajuda, { color: tema.tintaFraca }]}>
                Com o custo, a análise mostra a diferença entre preço e custo. Sem ele, nada é estimado.
              </Text>
            </View>

            <View style={styles.grupo}>
              <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Categoria</Text>
              {categorias.estado === 'erro' ? (
                <NotaV4 tema={tema} cor={tema.atencao} icone="alert" acao={(
                  <Tocavel accessibilityRole="button" onPress={carregarCategorias} style={styles.link} escala={false}>
                    <Text style={[tipo.apoioForte, { color: tema.atencao[1] }]}>Tentar de novo</Text>
                  </Tocavel>
                )}>
                  Não foi possível carregar as categorias. O produto pode ser salvo sem categoria.
                </NotaV4>
              ) : categorias.estado === 'carregando' && categorias.lista.length === 0 ? (
                <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>Carregando categorias…</Text>
              ) : (
                <FileiraChips rotulo="Categoria" valor={formulario.categoriaId} opcoes={opcoesCategoria}
                  onChange={(id) => alterar('categoriaId', id)} />
              )}
              {erros.categoria ? <Text style={[tipo.apoioForte, { color: tema.textoErro }]}>{erros.categoria}</Text> : null}
            </View>

            <View style={styles.grupo}>
              <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Cor do card</Text>
              <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>Escolha uma cor ou deixe no automático.</Text>
              <View accessibilityRole="radiogroup" accessibilityLabel="Cor do card" style={styles.coresCard}>
                {[
                  { id: null, rotulo: 'Auto', par: [representacaoAutomatica.fundo, representacaoAutomatica.tinta] },
                  { id: 'salgados', rotulo: 'Pêssego', par: tema.categoria.salgados },
                  { id: 'bebidas', rotulo: 'Azul', par: tema.categoria.bebidas },
                  { id: 'doces', rotulo: 'Lavanda', par: tema.categoria.doces },
                  { id: 'outros', rotulo: 'Neutra', par: tema.categoria.outros },
                ].map(({ id, rotulo, par }) => {
                  const selecionada = formulario.corCard === id;
                  return (
                    <Tocavel key={String(id)} accessibilityRole="radio" accessibilityLabel={rotulo}
                      accessibilityState={{ selected: selecionada }} onPress={() => alterar('corCard', id)}
                      style={styles.opcaoCor}>
                      <View style={[styles.amostraCor, { backgroundColor: par[0], borderColor: selecionada ? tema.tinta : tema.linha }]}>
                        {selecionada ? <Icone nome="check" cor={par[1]} tamanho={medida.icone.pequeno} /> : null}
                      </View>
                      <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaFraca }]}>{rotulo}</Text>
                    </Tocavel>
                  );
                })}
              </View>
            </View>

            <View style={[styles.cartao, { backgroundColor: tema.superficie }]}>
              <View style={styles.linhaInterruptor}>
                <View style={styles.flexivel}>
                  <Text style={[tipo.corpoForte, { color: tema.tinta }]}>Controlar estoque</Text>
                  <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>A cada venda, a quantidade baixa sozinha.</Text>
                </View>
                <Interruptor rotulo="Controlar estoque" ligado={estoque.controlar} desabilitado={editando}
                  onChange={(ligado) => setEstoque((atual) => ({ ...atual, controlar: ligado }))} />
              </View>
              {editando && (
                <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>
                  {estoque.controlar
                    ? `Hoje: ${formatarSaldo(estoqueAtual.saldo)} un. Para mudar, use “Ajustar estoque” no detalhe do produto.`
                    : 'Para começar a controlar, use “Ajustar estoque” no detalhe do produto.'}
                </Text>
              )}
              {!editando && estoque.controlar && (
                <Animated.View {...transicoes} style={styles.estoque}>
                  <View style={styles.linhaValores}>
                    <View style={styles.flexivel}>
                      <Campo rotulo="Quantidade agora" fundo={tema.fundo} sufixo="un." keyboardType="number-pad" placeholder="0"
                        value={estoque.quantidade} erro={erros.quantidade}
                        onChangeText={(texto) => {
                          setEstoque((atual) => ({ ...atual, quantidade: texto.replace(/\D/g, '') }));
                          setErros(({ quantidade: _ignorado, ...resto }) => resto);
                        }} />
                    </View>
                    <View style={styles.flexivel}>
                      <Campo rotulo="Avisar com" fundo={tema.fundo} sufixo="un." editable={false} placeholder="—"
                        accessibilityHint="Indisponível nesta versão" />
                    </View>
                  </View>
                  <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Quando acabar</Text>
                  <OpcaoRadio marcado titulo="Só avisar" descricao="A venda continua; você recebe um aviso." />
                  <OpcaoRadio desabilitado marcado={false} titulo="Bloquear a venda" descricao="Não deixa vender sem quantidade disponível." />
                  <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>
                    Aviso mínimo e bloqueio chegam junto com a regra de estoque (D03).
                  </Text>
                </Animated.View>
              )}
            </View>

            <View style={[styles.cartao, { backgroundColor: tema.superficie }]}>
              <Tocavel style={styles.linhaInterruptor} escala={false} onPress={() => setMaisDetalhes((aberto) => !aberto)}
                accessibilityRole="button" accessibilityState={{ expanded: maisDetalhes }}>
                <View style={styles.flexivel}>
                  <Text style={[tipo.corpoForte, { color: tema.tinta }]}>Mais detalhes</Text>
                  <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>Diferenciador, descrição e validade. Opcional.</Text>
                </View>
                <View style={maisDetalhes && styles.girado}><Icone nome="down" cor={tema.tinta} /></View>
              </Tocavel>
              {maisDetalhes ? (
                <Animated.View {...transicoes} style={styles.estoque}>
                  <Campo rotulo="Diferenciador" fundo={tema.fundo} value={formulario.diferenciador}
                    onChangeText={(valor) => alterar('diferenciador', valor)} placeholder="Ex.: Grande, sabor chocolate"
                    maxLength={LIMITE_DIFERENCIADOR} erro={erros.diferenciador}
                    ajuda="Separa produtos com o mesmo nome, como tamanhos ou sabores." />
                  <Campo rotulo="Descrição" fundo={tema.fundo} multiline value={formulario.descricao}
                    onChangeText={(valor) => alterar('descricao', valor)} placeholder="Opcional"
                    maxLength={LIMITE_DESCRICAO} erro={erros.descricao}
                    ajuda={`${formulario.descricao.length}/${LIMITE_DESCRICAO}`} />
                  <Campo rotulo="Validade" fundo={tema.fundo} value={formulario.validade}
                    onChangeText={(valor) => alterar('validade', formatarEntradaData(valor))}
                    placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10} erro={erros.validade} />
                </Animated.View>
              ) : null}
            </View>

            {erroGeral ? <NotaV4 tema={tema} cor={tema.erro} icone="alert">{erroGeral}</NotaV4> : null}
          </View>
        </ScrollView>

        <RodapeFixo onAltura={definirAlturaRodape}>
          <Botao carregando={salvando} haptico="sucesso" onPress={salvar}>Salvar produto</Botao>
        </RodapeFixo>
      </KeyboardAvoidingView>
    </View>
    </Entrada>
  );
}

// ProdutoNovo.png / EscuroProdutoNovo.png
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: { flex: 1, backgroundColor: tema.fundo },
  flex: { flex: 1 },
  flexivel: { flex: 1, minWidth: 0, gap: espaco.x1 },
  conteudo: { paddingHorizontal: grade.margem },
  previa: {
    marginTop: espaco.x6, borderRadius: raio.r28, padding: espaco.x4,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x4,
  },
  link: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
  campos: { marginTop: espaco.x6, gap: grade.campoTopo },
  linhaValores: { flexDirection: 'row', gap: grade.gutter },
  ajuda: { marginTop: espaco.x2 },
  grupo: { gap: espaco.x2 },
  coresCard: { flexDirection: 'row', justifyContent: 'space-between', gap: espaco.x1 },
  opcaoCor: { minWidth: medida.alvoMinimo, minHeight: medida.alvoMinimo, alignItems: 'center', justifyContent: 'center', gap: espaco.x1, flex: 1 },
  amostraCor: { width: medida.alvoMinimo, height: medida.alvoMinimo, borderRadius: raio.r20, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  cartao: { borderRadius: raio.r28, padding: espaco.x4, gap: espaco.x4 },
  linhaInterruptor: { flexDirection: 'row', alignItems: 'center', gap: espaco.x4, minHeight: medida.alvoMinimo },
  estoque: { gap: espaco.x4 },
  girado: { transform: [{ rotate: '180deg' }] },
}));
