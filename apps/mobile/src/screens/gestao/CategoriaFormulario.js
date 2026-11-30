// UC07: criar ou editar (renomear/excluir) uma categoria. Sem protótipo no Figma: segue o
// padrão visual do Novo produto. Exclusão só para categoria sem produtos (decisão do usuário).

import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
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

import { useSessao } from '../../auth/ProvedorSessao';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { useProtegerFormulario } from '../../hooks/useProtegerFormulario';
import { criarCategoria, excluirCategoria, renomearCategoria } from '../../services/categorias';
import { estiloDaCategoria, textoQuantidade } from './Categorias';

const LIMITE_NOME = 100;

export default function CategoriaFormulario({ categoria = null, onVoltar, onSalva, onExcluida }) {
  useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const { requisitar } = useSessao();
  const tema = useTema();
  const styles = useEstilos();
  const CORES = coresDoTema(tema);
  const editando = Boolean(categoria);

  const [nome, setNome] = useState(categoria?.nome ?? '');
  const [erroNome, setErroNome] = useState(null);
  const [erroGeral, setErroGeral] = useState(null);
  const [acao, setAcao] = useState(null); // 'salvando' | 'excluindo'
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);

  const ocupado = Boolean(acao);
  const operacao = useRef(false);
  const liberarSaida = useProtegerFormulario({
    alterado: nome.trim() !== (categoria?.nome ?? ''),
    ocupado,
    fecharSobreposicao: confirmandoExclusao ? () => setConfirmandoExclusao(false) : undefined,
  });
  const quantidade = categoria?.quantidadeProdutos ?? 0;
  const estilo = estiloDaCategoria(nome, tema);
  const nomeExibido = nome.trim() || 'Nome da categoria';

  function alterarNome(valor) {
    setNome(valor);
    setErroNome(null);
  }

  // O que foi digitado fica na tela se algo falhar (RT07)
  function tratarErro(erro) {
    if (erro.campos?.nome) {
      setErroNome(erro.campos.nome);
      return;
    }
    setErroGeral(erro.message);
  }

  async function salvar() {
    if (operacao.current) return;
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErroNome('Erro! O nome é obrigatório.');
      return;
    }
    if (editando && nomeLimpo === categoria.nome) {
      onVoltar?.();
      return;
    }

    operacao.current = true;
    Keyboard.dismiss();
    setAcao('salvando');
    setErroGeral(null);
    try {
      const salva = editando
        ? await renomearCategoria(requisitar, categoria, nomeLimpo)
        : await criarCategoria(requisitar, nomeLimpo);
      if (onSalva) liberarSaida();
      onSalva?.(salva);
    } catch (erro) {
      tratarErro(erro);
    } finally {
      operacao.current = false;
      setAcao(null);
    }
  }

  async function excluir() {
    if (operacao.current) return;
    operacao.current = true;
    Keyboard.dismiss();
    setAcao('excluindo');
    setErroGeral(null);
    try {
      await excluirCategoria(requisitar, categoria.id);
      if (onExcluida) liberarSaida();
      onExcluida?.(categoria);
    } catch (erro) {
      setConfirmandoExclusao(false);
      setErroGeral(erro.message);
    } finally {
      operacao.current = false;
      setAcao(null);
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <MaterialCommunityIcons name="chevron-left" size={24} color={CORES.texto} />
            </TouchableOpacity>
            <Text style={styles.tituloTela} accessibilityRole="header">
              {editando ? 'Editar categoria' : 'Nova categoria'}
            </Text>
            <View style={styles.espacoCabecalho} />
          </View>

          <View style={styles.cardPrevia}>
            <View style={[styles.icone, { backgroundColor: estilo.fundo }]}>
              <MaterialCommunityIcons name={estilo.icone} size={32} color={estilo.cor} />
            </View>
            <View style={styles.previaTextos}>
              <Text style={styles.previaNome} numberOfLines={2}>
                {nomeExibido}
              </Text>
              <Text style={styles.previaDescricao}>
                {editando ? textoQuantidade(quantidade) : 'O ícone é escolhido pelo nome da categoria.'}
              </Text>
            </View>
          </View>

          <Text style={styles.rotulo}>
            Nome<Text style={styles.asterisco}> *</Text>
          </Text>
          <TextInput
            style={[styles.campo, erroNome && styles.campoComErro]}
            value={nome}
            onChangeText={alterarNome}
            onSubmitEditing={salvar}
            placeholder="Ex.: Salgados"
            placeholderTextColor={CORES.placeholder}
            maxLength={LIMITE_NOME}
            autoCapitalize="sentences"
            autoFocus={!editando}
            returnKeyType="done"
            editable={!ocupado}
            accessibilityLabel="Nome"
          />
          {erroNome ? (
            <Text style={[styles.ajuda, styles.ajudaErro]} accessibilityLiveRegion="polite">
              {erroNome}
            </Text>
          ) : (
            <Text style={styles.ajuda}>
              {editando
                ? `${nome.length}/${LIMITE_NOME} · Os produtos continuam na categoria com o novo nome.`
                : `${nome.length}/${LIMITE_NOME} · Aparece nos filtros de Produtos.`}
            </Text>
          )}

          {erroGeral ? (
            <View style={styles.erroGeral} accessibilityLiveRegion="polite">
              <MaterialCommunityIcons name="alert-circle-outline" size={20} color={CORES.erro} />
              <Text style={styles.erroGeralTexto}>{erroGeral}</Text>
            </View>
          ) : null}

          {editando ? (
            <View style={styles.cardExcluir}>
              <Text style={styles.tituloExcluir}>Excluir categoria</Text>
              {quantidade > 0 ? (
                <Text style={styles.textoExcluir}>
                  {`Esta categoria tem ${textoQuantidade(quantidade)}. Para excluí-la, mova os produtos para outra categoria antes.`}
                </Text>
              ) : confirmandoExclusao ? (
                <>
                  <Text style={styles.textoExcluir}>
                    {`Excluir “${categoria.nome}”? Isso não pode ser desfeito.`}
                  </Text>
                  <View style={styles.linhaConfirmacao}>
                    <TouchableOpacity
                      style={[styles.botaoSecundario, styles.flex]}
                      onPress={() => setConfirmandoExclusao(false)}
                      disabled={ocupado}
                      accessibilityRole="button"
                    >
                      <Text style={styles.botaoSecundarioTexto}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.botaoPerigo, styles.flex, ocupado && styles.botaoOcupado]}
                      onPress={excluir}
                      disabled={ocupado}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: ocupado, busy: acao === 'excluindo' }}
                    >
                      {acao === 'excluindo' ? <ActivityIndicator color={CORES.perigoTexto} style={styles.indicador} /> : null}
                      <Text style={styles.botaoPerigoTexto}>{acao === 'excluindo' ? 'Excluindo…' : 'Excluir'}</Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.textoExcluir}>Nenhum produto ativo usa esta categoria.</Text>
                  <TouchableOpacity
                    style={styles.botaoSecundario}
                    onPress={() => setConfirmandoExclusao(true)}
                    disabled={ocupado}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.botaoSecundarioTexto, styles.textoPerigo]}>Excluir categoria</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.rodape}>
          <TouchableOpacity
            style={[styles.botaoSalvar, ocupado && styles.botaoOcupado]}
            onPress={salvar}
            disabled={ocupado}
            accessibilityRole="button"
            accessibilityState={{ disabled: ocupado, busy: acao === 'salvando' }}
          >
            {acao === 'salvando' ? <ActivityIndicator color={CORES.ctaTexto} style={styles.indicador} /> : null}
            <Text style={styles.botaoSalvarTexto}>
              {acao === 'salvando' ? 'Salvando…' : editando ? 'Salvar alterações' : 'Criar categoria'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Papéis de cor desta tela → tokens do theme.js (claro e escuro).
function coresDoTema(tema) {
  return {
    fundo: tema.fundo,
    superficie: tema.superficie,
    elevada: tema.elevada,
    texto: tema.tinta,
    textoSecundario: tema.tintaSuave,
    placeholder: tema.placeholder,
    erro: tema.textoErro,
    fundoErro: tema.erro[0],
    perigo: tema.erro[1],
    perigoTexto: tema.erro[0],
    cta: tema.cta,
    ctaTexto: tema.ctaTexto,
  };
}

const FONTES = {
  regular: 'PlusJakartaSans_400Regular',
  medio: 'PlusJakartaSans_500Medium',
  semiNegrito: 'PlusJakartaSans_600SemiBold',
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
  conteudo: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 20 : 20,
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
    alignItems: 'center',
    backgroundColor: CORES.superficie,
    borderRadius: 20,
    padding: 12,
    gap: 14,
    marginBottom: 20,
  },
  icone: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previaTextos: {
    flex: 1,
    gap: 4,
  },
  previaNome: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 15,
    color: CORES.texto,
  },
  previaDescricao: {
    fontFamily: FONTES.regular,
    fontSize: 12,
    color: CORES.textoSecundario,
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
  campoComErro: {
    borderColor: CORES.erro,
  },
  ajuda: {
    fontFamily: FONTES.regular,
    fontSize: 11,
    lineHeight: 16,
    color: CORES.textoSecundario,
    marginTop: 6,
    marginBottom: 16,
  },
  ajudaErro: {
    color: CORES.erro,
  },
  erroGeral: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: CORES.fundoErro,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  erroGeralTexto: {
    flex: 1,
    fontFamily: FONTES.medio,
    fontSize: 12,
    lineHeight: 18,
    color: CORES.erro,
  },
  cardExcluir: {
    backgroundColor: CORES.superficie,
    borderRadius: 20,
    padding: 16,
    gap: 10,
  },
  tituloExcluir: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 14,
    color: CORES.texto,
  },
  textoExcluir: {
    fontFamily: FONTES.regular,
    fontSize: 12,
    lineHeight: 18,
    color: CORES.textoSecundario,
  },
  linhaConfirmacao: {
    flexDirection: 'row',
    gap: 10,
  },
  botaoSecundario: {
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: CORES.elevada,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  botaoSecundarioTexto: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 13,
    color: CORES.texto,
  },
  textoPerigo: {
    color: CORES.erro,
  },
  botaoPerigo: {
    flexDirection: 'row',
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: CORES.perigo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoPerigoTexto: {
    fontFamily: FONTES.semiNegrito,
    fontSize: 13,
    color: CORES.perigoTexto,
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
  botaoOcupado: {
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
