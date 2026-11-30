// UC03 — Cadastrar produto e UC05 — Editar produto (Figma 3.3 · Novo / editar produto).
// Com a prop `produto` (formato das telas, com `versao`) a tela abre preenchida e salva a edição.
// Obrigatórios: nome e preço. Opcionais: custo, categoria e "Mais detalhes" (diferenciador, descrição, validade).
// O card "Controlar estoque" do Figma pertence ao UC08 (D03 pendente) e ainda não está nesta tela.
// As chamadas usam a sessão do UC01: o produto é salvo no negócio selecionado pelo usuário logado.

import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { useSessao } from '../auth/ProvedorSessao';
import { criarUseEstilos, useTema } from '../hooks/useTema';
import { useProtegerFormulario } from '../hooks/useProtegerFormulario';
import { listarCategorias } from '../services/categorias';
import { cadastrarProduto, editarProduto, novaChaveOperacao } from '../services/produtos';
import { formatarEntradaData, paraDataApi } from '../utils/data';
import { formatarEntradaDinheiro, paraDecimalApi } from '../utils/dinheiro';
import { sugerirIcone } from '../utils/iconeProduto';
import { paraFormularioProduto } from '../utils/produtoExibicao';

const LIMITE_NOME = 60;
const LIMITE_DIFERENCIADOR = 100;
const LIMITE_DESCRICAO = 500;

const FORMULARIO_VAZIO = {
  nome: '',
  preco: '',
  custo: '',
  categoriaId: null,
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
  diferenciador: 'diferenciador',
  descricao: 'descricao',
  validade: 'validade',
};

const CAMPOS_MAIS_DETALHES = ['diferenciador', 'descricao', 'validade'];

export default function NovoProdutoScreen({ produto: produtoEmEdicao = null, onVoltar, onProdutoSalvo }) {
  const editando = Boolean(produtoEmEdicao);
  const [fontesCarregadas] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const { requisitar } = useSessao();
  const styles = useEstilos();
  const CORES = useCores();

  const [formularioInicial] = useState(() =>
    editando ? paraFormularioProduto(produtoEmEdicao) : FORMULARIO_VAZIO
  );
  const [formulario, setFormulario] = useState(formularioInicial);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const liberarSaida = useProtegerFormulario({
    alterado: Object.keys(FORMULARIO_VAZIO).some((campo) => formulario[campo] !== formularioInicial[campo]),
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
        if (ativa) {
          setCategorias({ estado: 'pronto', lista: lista || [] });
        }
      })
      .catch(() => {
        if (ativa) {
          setCategorias((atual) => ({ ...atual, estado: 'erro' }));
        }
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
      if (!atuais[chaveErro]) {
        return atuais;
      }
      const { [chaveErro]: _removido, ...restantes } = atuais;
      return restantes;
    });
    setErroGeral(null);
  }

  function validarLocalmente() {
    const encontrados = {};

    if (!formulario.nome.trim()) {
      encontrados.nome = 'Erro! O nome é obrigatório.';
    }
    if (paraDecimalApi(formulario.preco) === null) {
      encontrados.preco = 'Erro! O preço de venda é obrigatório.';
    }
    if (paraDataApi(formulario.validade) === undefined) {
      encontrados.validade = 'Erro! Informe a validade no formato DD/MM/AAAA.';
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
      if (campo) {
        porCampo[campo] = mensagem;
      }
    });

    if (Object.keys(porCampo).length === 0) {
      setErroGeral(erro.message);
      return;
    }

    setErros(porCampo);
    if (CAMPOS_MAIS_DETALHES.some((campo) => porCampo[campo])) {
      setMaisDetalhes(true);
    }
  }

  async function salvar() {
    if (enviando.current) {
      return;
    }

    const encontrados = validarLocalmente();
    if (Object.keys(encontrados).length > 0) {
      setErros(encontrados);
      if (encontrados.validade) {
        setMaisDetalhes(true);
      }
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
      const produto = editando
        ? await editarProduto(requisitar, produtoEmEdicao, dados)
        : await cadastrarProduto(requisitar, dados, tentativa.current.chave);
      tentativa.current = null;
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

  if (!fontesCarregadas) {
    return (
      <SafeAreaView edges={['bottom']} style={[styles.container, styles.centralizado]}>
        <ActivityIndicator color={CORES.texto} />
      </SafeAreaView>
    );
  }

  const nomeExibido = formulario.nome.trim() || 'Nome do produto';
  const diferenciadorExibido = formulario.diferenciador.trim();
  const { icone, palavra } = sugerirIcone(formulario.nome);

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.conteudo}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.cabecalho}>
            <TouchableOpacity
              style={styles.botaoVoltar}
              onPress={onVoltar}
              disabled={salvando}
              accessibilityState={{ disabled: salvando }}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <MaterialCommunityIcons name="chevron-left" size={24} color={CORES.texto} />
            </TouchableOpacity>
            <Text style={styles.tituloTela} accessibilityRole="header">
              {editando ? 'Editar produto' : 'Novo produto'}
            </Text>
            <View style={styles.espacoCabecalho} />
          </View>

          <View style={styles.cardPrevia}>
            <View style={styles.icone}>
              <MaterialCommunityIcons name={icone} size={40} color={CORES.icone} />
            </View>
            <View style={styles.previaTextos}>
              <Text style={styles.previaNome} numberOfLines={2}>
                {nomeExibido}
                {diferenciadorExibido ? (
                  <Text style={styles.previaDiferenciador}>{` · ${diferenciadorExibido}`}</Text>
                ) : null}
              </Text>
              <Text style={styles.previaDescricao}>
                {palavra
                  ? `Ícone escolhido pela palavra “${palavra}”.`
                  : 'O ícone é escolhido pelo nome do produto.'}
              </Text>
              <TouchableOpacity onPress={() => setAvisoFoto(true)} accessibilityRole="button">
                <Text style={styles.link}>Adicionar foto</Text>
              </TouchableOpacity>
              {avisoFoto ? (
                <Text style={styles.ajuda}>Fotos ainda não podem ser salvas. Em breve!</Text>
              ) : null}
            </View>
          </View>

          <Rotulo texto="Nome" obrigatorio />
          <TextInput
            style={[styles.campo, erros.nome && styles.campoComErro]}
            value={formulario.nome}
            onChangeText={(valor) => alterar('nome', valor)}
            placeholder="Ex.: Pastel de frango"
            placeholderTextColor={CORES.placeholder}
            maxLength={LIMITE_NOME}
            autoCapitalize="sentences"
            accessibilityLabel="Nome"
          />
          <TextoAjuda erro={erros.nome}>
            {`${formulario.nome.length}/${LIMITE_NOME} · Aparece no card e no recibo`}
          </TextoAjuda>

          <View style={styles.linhaValores}>
            <View style={styles.colunaValor}>
              <Rotulo texto="Preço" obrigatorio />
              <CampoDinheiro
                valor={formulario.preco}
                onAlterar={(valor) => alterar('preco', valor)}
                placeholder="0,00"
                comErro={Boolean(erros.preco)}
                rotulo="Preço"
              />
            </View>
            <View style={styles.colunaValor}>
              <Rotulo texto="Custo" />
              <CampoDinheiro
                valor={formulario.custo}
                onAlterar={(valor) => alterar('custo', valor)}
                placeholder="Opcional"
                comErro={Boolean(erros.custo)}
                rotulo="Custo"
              />
            </View>
          </View>
          {erros.preco ? <TextoAjuda erro={erros.preco} /> : null}
          {erros.custo ? <TextoAjuda erro={erros.custo} /> : null}
          <TextoAjuda>
            Com o custo, a análise mostra a diferença entre preço e custo. Sem ele, nada é estimado.
          </TextoAjuda>

          <Rotulo texto="Categoria" />
          <SeletorCategoria
            categorias={categorias}
            selecionada={formulario.categoriaId}
            onSelecionar={(id) => alterar('categoriaId', id)}
            onTentarDeNovo={carregarCategorias}
          />
          {erros.categoria ? <TextoAjuda erro={erros.categoria} /> : null}

          <View style={styles.cardDetalhes}>
            <TouchableOpacity
              style={styles.cabecalhoDetalhes}
              onPress={() => setMaisDetalhes((aberto) => !aberto)}
              accessibilityRole="button"
              accessibilityState={{ expanded: maisDetalhes }}
            >
              <View style={styles.flex}>
                <Text style={styles.tituloDetalhes}>Mais detalhes</Text>
                <Text style={styles.ajudaDetalhes}>Diferenciador, descrição e validade. Opcional.</Text>
              </View>
              <MaterialCommunityIcons
                name={maisDetalhes ? 'chevron-up' : 'chevron-down'}
                size={24}
                color={CORES.texto}
              />
            </TouchableOpacity>

            {maisDetalhes ? (
              <View style={styles.camposDetalhes}>
                <Rotulo texto="Diferenciador" />
                <TextInput
                  style={[styles.campo, styles.campoClaro, erros.diferenciador && styles.campoComErro]}
                  value={formulario.diferenciador}
                  onChangeText={(valor) => alterar('diferenciador', valor)}
                  placeholder="Ex.: Grande, sabor chocolate"
                  placeholderTextColor={CORES.placeholder}
                  maxLength={LIMITE_DIFERENCIADOR}
                  accessibilityLabel="Diferenciador"
                />
                <TextoAjuda erro={erros.diferenciador}>
                  Separa produtos com o mesmo nome, como tamanhos ou sabores.
                </TextoAjuda>

                <Rotulo texto="Descrição" />
                <TextInput
                  style={[
                    styles.campo,
                    styles.campoClaro,
                    styles.campoMultilinha,
                    erros.descricao && styles.campoComErro,
                  ]}
                  value={formulario.descricao}
                  onChangeText={(valor) => alterar('descricao', valor)}
                  placeholder="Opcional"
                  placeholderTextColor={CORES.placeholder}
                  maxLength={LIMITE_DESCRICAO}
                  multiline
                  textAlignVertical="top"
                  accessibilityLabel="Descrição"
                />
                <TextoAjuda erro={erros.descricao}>
                  {`${formulario.descricao.length}/${LIMITE_DESCRICAO}`}
                </TextoAjuda>

                <Rotulo texto="Validade" />
                <TextInput
                  style={[styles.campo, styles.campoClaro, erros.validade && styles.campoComErro]}
                  value={formulario.validade}
                  onChangeText={(valor) => alterar('validade', formatarEntradaData(valor))}
                  placeholder="DD/MM/AAAA"
                  placeholderTextColor={CORES.placeholder}
                  keyboardType="number-pad"
                  maxLength={10}
                  accessibilityLabel="Validade"
                />
                {erros.validade ? <TextoAjuda erro={erros.validade} /> : null}
              </View>
            ) : null}
          </View>

          {erroGeral ? (
            <View style={styles.erroGeral} accessibilityLiveRegion="polite">
              <MaterialCommunityIcons name="alert-circle-outline" size={20} color={CORES.erro} />
              <Text style={styles.erroGeralTexto}>{erroGeral}</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.rodape}>
          <TouchableOpacity
            style={[styles.botaoSalvar, salvando && styles.botaoSalvando]}
            onPress={salvar}
            disabled={salvando}
            accessibilityRole="button"
            accessibilityState={{ disabled: salvando, busy: salvando }}
          >
            {salvando ? <ActivityIndicator color={CORES.ctaTexto} style={styles.indicador} /> : null}
            <Text style={styles.botaoSalvarTexto}>{salvando ? 'Salvando…' : 'Salvar produto'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Rotulo({ texto, obrigatorio = false }) {
  const styles = useEstilos();
  return (
    <Text style={styles.rotulo}>
      {texto}
      {obrigatorio ? <Text style={styles.asterisco}> *</Text> : null}
    </Text>
  );
}

function TextoAjuda({ children, erro }) {
  const styles = useEstilos();
  if (erro) {
    return (
      <Text style={[styles.ajuda, styles.ajudaErro]} accessibilityLiveRegion="polite">
        {erro}
      </Text>
    );
  }
  return children ? <Text style={styles.ajuda}>{children}</Text> : null;
}

function CampoDinheiro({ valor, onAlterar, placeholder, comErro, rotulo }) {
  const styles = useEstilos();
  const CORES = useCores();
  return (
    <View style={[styles.campo, styles.campoDinheiro, comErro && styles.campoComErro]}>
      <Text style={styles.prefixoMoeda}>R$</Text>
      <TextInput
        style={styles.entradaDinheiro}
        value={valor}
        onChangeText={(texto) => onAlterar(formatarEntradaDinheiro(texto))}
        placeholder={placeholder}
        placeholderTextColor={CORES.placeholder}
        keyboardType="number-pad"
        accessibilityLabel={rotulo}
      />
    </View>
  );
}

function SeletorCategoria({ categorias, selecionada, onSelecionar, onTentarDeNovo }) {
  const styles = useEstilos();
  const CORES = useCores();
  if (categorias.estado === 'carregando' && categorias.lista.length === 0) {
    return (
      <View style={styles.estadoCategorias}>
        <ActivityIndicator size="small" color={CORES.texto} />
        <Text style={styles.ajuda}>Carregando categorias…</Text>
      </View>
    );
  }

  if (categorias.estado === 'erro') {
    return (
      <View style={styles.estadoCategorias}>
        <Text style={[styles.ajuda, styles.flex]}>
          Não foi possível carregar as categorias. O produto pode ser salvo sem categoria.
        </Text>
        <TouchableOpacity onPress={onTentarDeNovo} accessibilityRole="button">
          <Text style={styles.link}>Tentar de novo</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const opcoes = [
    ...categorias.lista.map((categoria) => ({ id: categoria.id, nome: categoria.nome })),
    { id: null, nome: 'Sem categoria' },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chips}
      contentContainerStyle={styles.chipsConteudo}
      keyboardShouldPersistTaps="handled"
    >
      {opcoes.map((opcao) => {
        const ativa = opcao.id === selecionada;
        return (
          <TouchableOpacity
            key={opcao.id ?? 'sem-categoria'}
            style={[styles.chip, ativa && styles.chipAtivo]}
            onPress={() => onSelecionar(opcao.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: ativa }}
          >
            <Text style={[styles.chipTexto, ativa && styles.chipTextoAtivo]}>{opcao.nome}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// Papéis de cor desta tela → tokens do theme.js (claro e escuro).
function coresDoTema(tema) {
  return {
    fundo: tema.fundo,
    superficie: tema.superficie,
    superficieClara: tema.elevada,
    texto: tema.tinta,
    textoSecundario: tema.tintaSuave,
    placeholder: tema.placeholder,
    icone: tema.categoria.salgados[1],
    fundoIcone: tema.categoria.salgados[0],
    link: tema.link,
    erro: tema.textoErro,
    fundoErro: tema.erro[0],
    selecao: tema.selecao,
    selecaoTexto: tema.selecaoTexto,
    cta: tema.cta,
    ctaTexto: tema.ctaTexto,
  };
}

function useCores() {
  return coresDoTema(useTema());
}

const FONTES = {
  regular: 'PlusJakartaSans_400Regular',
  medio: 'PlusJakartaSans_500Medium',
  semiNegrito: 'PlusJakartaSans_600SemiBold',
  negrito: 'PlusJakartaSans_700Bold',
};

const useEstilos = criarUseEstilos((tema) => {
  const CORES = coresDoTema(tema);
  return StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: CORES.fundo,
  },
  centralizado: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  conteudo: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 120,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  botaoVoltar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CORES.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tituloTela: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 18,
    color: CORES.texto,
  },
  espacoCabecalho: {
    width: 40,
  },
  cardPrevia: {
    flexDirection: 'row',
    backgroundColor: CORES.superficie,
    borderRadius: 20,
    padding: 12,
    gap: 14,
    marginBottom: 20,
  },
  icone: {
    width: 76,
    height: 76,
    borderRadius: 16,
    backgroundColor: CORES.fundoIcone,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previaTextos: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  previaNome: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 14,
    color: CORES.texto,
  },
  previaDiferenciador: {
    fontFamily: FONTES.regular,
    color: CORES.textoSecundario,
  },
  previaDescricao: {
    fontFamily: FONTES.regular,
    fontSize: 12,
    color: CORES.textoSecundario,
  },
  link: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 12,
    color: CORES.link,
    marginTop: 4,
  },
  rotulo: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 12,
    color: CORES.texto,
    marginBottom: 8,
  },
  asterisco: {
    color: CORES.erro,
  },
  campo: {
    backgroundColor: CORES.superficie,
    borderRadius: 24,
    minHeight: 48,
    paddingHorizontal: 16,
    fontFamily: FONTES.regular,
    fontSize: 14,
    color: CORES.texto,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  campoClaro: {
    backgroundColor: CORES.superficieClara,
  },
  campoMultilinha: {
    minHeight: 96,
    borderRadius: 18,
    paddingTop: 14,
    paddingBottom: 14,
  },
  campoComErro: {
    borderColor: CORES.erro,
  },
  campoDinheiro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prefixoMoeda: {
    fontFamily: FONTES.regular,
    fontSize: 14,
    color: CORES.textoSecundario,
  },
  entradaDinheiro: {
    flex: 1,
    minHeight: 46,
    fontFamily: FONTES.regular,
    fontSize: 14,
    color: CORES.texto,
  },
  ajuda: {
    fontFamily: FONTES.regular,
    fontSize: 11,
    lineHeight: 16,
    color: CORES.textoSecundario,
    marginTop: 6,
    marginBottom: 14,
  },
  ajudaErro: {
    color: CORES.erro,
  },
  linhaValores: {
    flexDirection: 'row',
    gap: 12,
  },
  colunaValor: {
    flex: 1,
  },
  chips: {
    marginHorizontal: -20,
    marginBottom: 20,
  },
  chipsConteudo: {
    paddingHorizontal: 20,
    gap: 8,
  },
  chip: {
    backgroundColor: CORES.superficie,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  chipAtivo: {
    backgroundColor: CORES.selecao,
  },
  chipTexto: {
    fontFamily: FONTES.medio,
    fontSize: 12,
    color: CORES.texto,
  },
  chipTextoAtivo: {
    color: CORES.selecaoTexto,
    fontFamily: FONTES.semiNegrito,
  },
  estadoCategorias: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  cardDetalhes: {
    backgroundColor: CORES.superficie,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  cabecalhoDetalhes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tituloDetalhes: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 14,
    color: CORES.texto,
  },
  ajudaDetalhes: {
    fontFamily: FONTES.regular,
    fontSize: 12,
    color: CORES.textoSecundario,
    marginTop: 2,
  },
  camposDetalhes: {
    marginTop: 16,
  },
  erroGeral: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: CORES.fundoErro,
    borderRadius: 16,
    padding: 14,
  },
  erroGeralTexto: {
    flex: 1,
    fontFamily: FONTES.medio,
    fontSize: 12,
    lineHeight: 18,
    color: CORES.erro,
  },
  rodape: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 16,
  },
  botaoSalvar: {
    flexDirection: 'row',
    height: 54,
    borderRadius: 27,
    backgroundColor: CORES.cta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoSalvando: {
    opacity: 0.7,
  },
  indicador: {
    marginRight: 10,
  },
  botaoSalvarTexto: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 15,
    color: CORES.ctaTexto,
  },
  });
});
