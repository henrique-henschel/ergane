// UC07: criar ou editar (renomear/excluir) uma categoria. Sem referência no design V4: segue o
// padrão do Novo produto (prévia, Campo, rodapé fixo) e a confirmação destrutiva em folha com botão de risco.

import { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { espaco, grade, medida, raio, tipo } from '../../../theme';
import { useSessao } from '../../auth/ProvedorSessao';
import { TituloSecao } from '../../components/Blocos';
import { Entrada } from '../../components/Movimento';
import { CartaoV4, FolhaV4, LinhaV4, NotaV4, TelaV4 } from '../../components/TelaV4';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { useProtegerFormulario } from '../../hooks/useProtegerFormulario';
import { criarCategoria, excluirCategoria, renomearCategoria } from '../../services/categorias';
import { Botao, Campo } from '../acesso/componentes';
import { LeadCategoria, estiloDaCategoria, textoQuantidade } from './Categorias';

const LIMITE_NOME = 100;

export default function CategoriaFormulario({ categoria = null, onVoltar, onSalva, onExcluida }) {
  const { requisitar } = useSessao();
  const tema = useTema();
  const styles = useEstilos();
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
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TelaV4
        titulo={editando ? 'Editar categoria' : 'Nova categoria'}
        onVoltar={onVoltar}
        cabecalhoDesabilitado={ocupado}
        gap={grade.campoTopo}
        rodape={(
          <Botao carregando={acao === 'salvando'} desabilitado={ocupado} haptico="sucesso" onPress={salvar}>
            {editando ? 'Salvar alterações' : 'Criar categoria'}
          </Botao>
        )}
      >
        <Entrada style={[styles.previa, { backgroundColor: tema.superficie }]}>
          <LeadCategoria estilo={estilo} tamanho={medida.midiaPrevia} />
          <View style={styles.flexivel}>
            <Text style={[tipo.corpoForte, { color: tema.tinta }]} numberOfLines={2}>{nomeExibido}</Text>
            <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>
              {editando ? textoQuantidade(quantidade) : 'O ícone é escolhido pelo nome da categoria.'}
            </Text>
          </View>
        </Entrada>

        <Campo
          rotulo="Nome"
          obrigatorio
          value={nome}
          onChangeText={alterarNome}
          onSubmitEditing={salvar}
          placeholder="Ex.: Salgados"
          maxLength={LIMITE_NOME}
          autoCapitalize="sentences"
          autoFocus={!editando}
          returnKeyType="done"
          editable={!ocupado}
          erro={erroNome}
          ajuda={editando
            ? `${nome.length}/${LIMITE_NOME} · Os produtos continuam na categoria com o novo nome.`
            : `${nome.length}/${LIMITE_NOME} · Aparece nos filtros de Produtos.`}
        />

        {erroGeral ? <NotaV4 tema={tema} cor={tema.erro} icone="alert">{erroGeral}</NotaV4> : null}

        {editando ? (
          <View>
            <TituloSecao titulo="Ações" primeiro />
            <CartaoV4 tema={tema}>
              {quantidade > 0 ? (
                <LinhaV4 tema={tema} icone="trash" rotulo="Excluir categoria" linhasDetalhe={3}
                  detalhe={`Tem ${textoQuantidade(quantidade)}. Mova os produtos para outra categoria antes de excluir.`} />
              ) : (
                <LinhaV4 tema={tema} risco icone="trash" rotulo="Excluir categoria"
                  detalhe="Nenhum produto ativo usa esta categoria." onPress={ocupado ? undefined : () => setConfirmandoExclusao(true)} />
              )}
            </CartaoV4>
          </View>
        ) : null}
      </TelaV4>

      {editando && (
        <FolhaV4
          visivel={confirmandoExclusao}
          onFechar={() => setConfirmandoExclusao(false)}
          bloqueada={acao === 'excluindo'}
          titulo={`Excluir “${categoria.nome}”?`}
          subtitulo="Isso não pode ser desfeito."
          rodape={(
            <>
              <Botao variante="risco" icone="trash" carregando={acao === 'excluindo'} onPress={excluir}>Excluir categoria</Botao>
              <Botao variante="texto" desabilitado={ocupado} onPress={() => setConfirmandoExclusao(false)}>Manter categoria</Botao>
            </>
          )}
        >
          <NotaV4 tema={tema}>Os produtos e as vendas não são afetados.</NotaV4>
        </FolhaV4>
      )}
    </KeyboardAvoidingView>
  );
}

const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  flex: { flex: 1, backgroundColor: tema.fundo },
  flexivel: { flex: 1, minWidth: 0, gap: espaco.x1 },
  previa: { borderRadius: raio.r28, padding: espaco.x4, flexDirection: 'row', alignItems: 'center', gap: espaco.x4 },
}));
