import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { Tocavel } from '../../components/Tocavel';

import { espaco, grade, medida, raio, SELOS, tipo } from '../../../theme';
import {
  AvatarNegocio,
  Botao,
  ErroOperacao,
  Icone,
  TelaAcesso,
  Titulo,
  useOperacao,
  useTemaAcesso,
} from './componentes';

const papeis = {
  PROPRIETARIO: 'Proprietária',
  ADMINISTRADOR: 'Administrador',
  FUNCIONARIO: 'Funcionária',
};

export function EscolherNegocio({
  contas = [],
  onSelecionar,
  onSair,
  onAtualizar,
  onVoltar,
  mensagem,
}) {
  const tema = useTemaAcesso();
  const operacao = useOperacao();
  const [contaEmSelecao, setContaEmSelecao] = useState(null);
  const total = contas.length;
  const subtitulo = total === 1 ? 'Você tem acesso a 1 negócio.' : `Você tem acesso a ${total} negócios.`;

  function selecionar(contaId) {
    return operacao.executar(async () => {
      setContaEmSelecao(contaId);
      await onSelecionar(contaId);
    });
  }

  function atualizar() {
    return operacao.executar(async () => {
      setContaEmSelecao(null);
      await onAtualizar();
    });
  }

  function linha({ item: conta, index }) {
    const papel = papeis[conta.papel];
    const selo = papel && SELOS[papel][tema.nome];
    const selecionando = operacao.carregando && contaEmSelecao === conta.contaId;

    return (
      <Tocavel
        accessibilityRole="button"
        escala={false}
        accessibilityLabel={papel ? `${conta.nome}, ${papel}` : conta.nome}
        accessibilityState={{ busy: selecionando, disabled: operacao.carregando }}
        onPress={() => selecionar(conta.contaId)}
        disabled={operacao.carregando}
        style={[
          styles.linha,
          { backgroundColor: tema.superficie },
          index === 0 && styles.primeiraLinha,
          index === total - 1 && styles.ultimaLinha,
        ]}
      >
        <AvatarNegocio nome={conta.nome} />
        <View style={styles.dadosConta}>
          <Text style={[tipo.corpo, { color: tema.tinta }]} numberOfLines={2}>{conta.nome}</Text>
          {selo && (
            <Text style={[tipo.selo, styles.papel, { color: selo.tinta, backgroundColor: selo.fundo }]} maxFontSizeMultiplier={1.3}>
              {papel}
            </Text>
          )}
        </View>
        {selecionando ? (
          <ActivityIndicator color={tema.tinta} />
        ) : (
          <Icone nome="chev" cor={tema.tintaMuitoFraca} tamanho={medida.icone.pequeno} traco={medida.traco.cabecalho} />
        )}
      </Tocavel>
    );
  }

  return (
    <TelaAcesso
      onVoltar={onVoltar}
      bloqueiaVoltar={operacao.carregando}
      rolagem={false}
      rodape={onSair && (
        <Botao
          variante="secundario"
          onPress={() => operacao.executar(onSair)}
          desabilitado={operacao.carregando}
        >
          Sair da sessão
        </Botao>
      )}
    >
      <FlatList
        data={contas}
        keyExtractor={(conta) => conta.contaId}
        renderItem={linha}
        ListHeaderComponent={(
          <Titulo titulo="Onde vamos trabalhar hoje?" subtitulo={mensagem ?? subtitulo} />
        )}
        ItemSeparatorComponent={() => (
          <View style={{ backgroundColor: tema.superficie }}>
            <View style={[styles.divisoria, { backgroundColor: tema.linha }]} />
          </View>
        )}
        ListEmptyComponent={(
          <Text style={[tipo.corpo, { color: tema.tintaSuave }]}>
            Você pode pedir ao responsável pelo negócio para liberar seu acesso.
          </Text>
        )}
        ListFooterComponent={(
          <View style={styles.rodapeLista}>
            <ErroOperacao erro={operacao.erro} alternativa="Não foi possível acessar o negócio. Tente de novo." />
            {onAtualizar && (operacao.erro || total === 0) && (
              <Botao
                variante="secundario"
                onPress={atualizar}
                carregando={operacao.carregando && contaEmSelecao === null}
                desabilitado={operacao.carregando && contaEmSelecao !== null}
              >
                Atualizar negócios
              </Botao>
            )}
          </View>
        )}
      />
    </TelaAcesso>
  );
}

const styles = StyleSheet.create({
  linha: {
    minHeight: medida.linha,
    paddingHorizontal: espaco.x4,
    paddingVertical: espaco.x3,
    gap: grade.gutter,
    flexDirection: 'row',
    alignItems: 'center',
  },
  primeiraLinha: { borderTopLeftRadius: raio.r28, borderTopRightRadius: raio.r28 },
  ultimaLinha: { borderBottomLeftRadius: raio.r28, borderBottomRightRadius: raio.r28 },
  dadosConta: { flex: 1, minWidth: 0, gap: espaco.x1 },
  papel: {
    alignSelf: 'flex-start',
    paddingHorizontal: espaco.x2,
    paddingVertical: espaco.x1,
    borderRadius: raio.pilula,
    overflow: 'hidden',
  },
  divisoria: {
    height: StyleSheet.hairlineWidth,
    marginLeft: espaco.x4 + medida.avatar + grade.gutter,
  },
  rodapeLista: { gap: espaco.x4, paddingVertical: espaco.x4 },
});
