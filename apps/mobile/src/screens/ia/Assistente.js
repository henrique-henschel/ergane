import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { BlurTargetView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, marca, medida, raio, temas, tipo } from '../../../theme';
import { useConsultaDeTela } from '../../hooks/useConsultaDeTela';
import { useAssistenteIa } from '../../ia/useAssistenteIa';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { Icone } from '../acesso/componentes';
import { ThinkingOrb, VidroAssistente } from './EfeitosAssistente';

const SUGESTOES = [
  'Como posso organizar as vendas da semana?',
  'O que devo considerar ao repor o estoque?',
];

export default function Assistente() {
  const tema = temas.escuro;
  const insets = useSafeAreaInsets();
  const lista = useRef(null);
  const alvoVidro = useRef(null);
  const campo = useRef(null);
  const { requisitar } = useNegocio();
  const perfil = useConsultaDeTela(useCallback(() => requisitar('/api/perfil'), [requisitar]));
  const nome = perfil.dados?.nome?.trim().split(/\s+/)[0];
  const [rascunho, definirRascunho] = useState('');
  const chat = useAssistenteIa();
  const podeEnviar = chat.situacao === 'conectado' && !chat.gerando && rascunho.trim().length > 0;

  useEffect(() => {
    if (chat.mensagens.length) lista.current?.scrollToEnd({ animated: false });
  }, [chat.mensagens]);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/inicio');
  }

  function enviar() {
    if (chat.enviar(rascunho)) definirRascunho('');
  }

  const mensagemConexao = chat.situacao === 'indisponivel'
    ? 'Assistente indisponível'
    : chat.situacao === 'desconectado'
      ? 'Sem conexão com o assistente'
      : chat.situacao === 'reconectando'
        ? 'Reconectando ao assistente…'
        : chat.situacao === 'pausado'
          ? 'Conexão pausada'
          : 'Conectando ao Thiago…';

  return (
    <KeyboardAvoidingView
      style={[styles.tela, { backgroundColor: tema.fundo }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <BlurTargetView ref={alvoVidro} style={styles.fundo}>
        <LinearGradient colors={[marca.roxo, marca.lavandaTexto, tema.fundo, tema.fundo]}
          locations={[0, 0.22, 0.49, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.cabecalho}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={voltar}
          style={[styles.botaoVoltar, { backgroundColor: tema.superficie }]}
        >
          <View style={[styles.chevron, { borderColor: tema.tinta }]} />
        </Pressable>
        <Text accessibilityRole="header" numberOfLines={1} style={[styles.identidade, tipo.secao, { color: tema.tinta }]}>Thiago</Text>
      </View>

      {chat.situacao !== 'conectado' && (
        <View style={[styles.aviso, { backgroundColor: tema.atencao[0] }]}>
          {chat.situacao === 'conectando' || chat.situacao === 'reconectando'
            ? <ActivityIndicator size="small" color={tema.atencao[1]} />
            : null}
          <View style={styles.textoAviso}>
            <Text accessibilityLiveRegion="polite" style={[tipo.apoioForte, { color: tema.atencao[1] }]}>
              {chat.erroConexao || mensagemConexao}
            </Text>
            {chat.situacao === 'desconectado' || chat.situacao === 'indisponivel' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tentar conectar ao assistente novamente"
                onPress={chat.reconectar}
                style={styles.acaoAviso}
              >
                <Text style={[tipo.apoioForte, { color: tema.link }]}>Tentar novamente</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}

      {chat.aviso && chat.situacao === 'conectado' ? (
        <View style={[styles.aviso, { backgroundColor: tema.info[0] }]}>
          <Text accessibilityLiveRegion="polite" style={[tipo.apoio, { color: tema.info[1] }]}>{chat.aviso}</Text>
        </View>
      ) : null}

      <FlatList
        ref={lista}
        style={styles.lista}
        data={chat.mensagens}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.conteudoLista,
          chat.mensagens.length === 0 && styles.conteudoVazio,
        ]}
        ListEmptyComponent={(
          <View style={styles.vazioArea}>
            <Text style={[tipo.titulo, { color: tema.tinta }]}>
              {nome ? `Olá, ${nome}.\n` : ''}Como posso ajudar?
            </Text>
            <View style={styles.sugestoes}>
              <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Thiago · Assistente da Ergane</Text>
              <View style={styles.linhaSugestoes}>
                {SUGESTOES.map((sugestao, indice) => (
                  <Pressable key={sugestao} accessibilityRole="button"
                    accessibilityState={{ disabled: chat.situacao !== 'conectado' }}
                    disabled={chat.situacao !== 'conectado'}
                    onPress={() => { definirRascunho(sugestao); campo.current?.focus(); }}
                    style={[styles.sugestao, { backgroundColor: tema.superficie }]}>
                    <Text style={[tipo.corpo, { color: tema.tinta }]}>{sugestao}</Text>
                    <Icone nome={indice === 0 ? 'chart' : 'box'} cor={marca.lavanda} />
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        )}
        renderItem={({ item }) => <Mensagem item={item} tema={tema} />}
        onContentSizeChange={() => lista.current?.scrollToEnd({ animated: false })}
      />
      </BlurTargetView>

      {chat.gerando ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancelar resposta do Thiago"
          onPress={chat.cancelar}
          style={[styles.cancelar, { backgroundColor: tema.info[0] }]}
        >
          <Text style={[tipo.apoioForte, { color: tema.info[1] }]}>Cancelar resposta</Text>
        </Pressable>
      ) : null}

      <View style={[styles.compositor, { paddingBottom: Math.max(insets.bottom, espaco.x3) }]}>
        <VidroAssistente alvo={alvoVidro}>
        <TextInput
          ref={campo}
          accessibilityLabel="Mensagem para Thiago"
          accessibilityHint="Digite sua pergunta. O assistente não consulta dados reais do negócio."
          value={rascunho}
          onChangeText={definirRascunho}
          placeholder="Pergunte sobre seu negócio"
          placeholderTextColor={tema.placeholder}
          multiline
          maxLength={2000}
          editable={chat.situacao === 'conectado'}
          returnKeyType="default"
          style={[styles.campo, tipo.corpo, { color: tema.tinta }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar mensagem"
          accessibilityState={{ disabled: !podeEnviar }}
          disabled={!podeEnviar}
          onPress={enviar}
          style={[styles.enviar, { backgroundColor: tema.cta }, !podeEnviar && styles.desabilitado]}
        >
          <Icone nome="send" cor={tema.ctaTexto} />
        </Pressable>
        </VidroAssistente>
      </View>
    </KeyboardAvoidingView>
  );
}

function Mensagem({ item, tema }) {
  const usuario = item.tipo === 'usuario';
  const corFundo = usuario ? tema.destaque : tema.superficie;
  const corTexto = usuario ? tema.destaqueTexto : tema.tinta;

  return (
    <View style={[styles.linhaMensagem, usuario && styles.linhaUsuario]}>
      <View style={[styles.balao, { backgroundColor: corFundo }]}>
        <Text style={[tipo.selo, styles.autor, { color: usuario ? tema.destaqueTexto : tema.info[1] }]}>
          {usuario ? 'Você' : 'Thiago'}
        </Text>
        {item.texto ? (
          <Text
            accessible
            accessibilityLabel={`${usuario ? 'Você' : 'Thiago'}: ${item.texto}`}
            accessibilityLiveRegion={item.estado === 'concluida' ? 'polite' : 'none'}
            style={[tipo.corpo, { color: corTexto }]}
          >
            {item.texto}
          </Text>
        ) : null}
        {item.estado === 'gerando' && <ThinkingOrb preparando={!item.texto} />}
        {item.erro ? (
          <Text accessibilityLiveRegion="polite" style={[tipo.apoio, styles.erroMensagem, { color: tema.textoErro }]}>
            {item.erro}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  fundo: { flex: 1, marginBottom: -medida.botao },
  cabecalho: { minHeight: medida.cabecalho, flexDirection: 'row', alignItems: 'center', gap: espaco.x2, paddingHorizontal: espaco.x6, paddingVertical: espaco.x2 },
  botaoVoltar: { width: medida.botaoIcone, height: medida.botaoIcone, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
  chevron: { width: 10, height: 10, borderLeftWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '45deg' }], marginLeft: 4 },
  identidade: { flex: 1, minWidth: 0 },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: espaco.x3, paddingHorizontal: espaco.x4, paddingVertical: espaco.x3, marginHorizontal: espaco.x6, marginBottom: espaco.x2, borderRadius: raio.r20 },
  textoAviso: { flex: 1, minWidth: 0 },
  acaoAviso: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
  lista: { flex: 1 },
  conteudoLista: { flexGrow: 1, paddingHorizontal: espaco.x6, paddingTop: espaco.x4, paddingBottom: medida.botao + espaco.x4, gap: espaco.x3 },
  conteudoVazio: { paddingTop: espaco.x10 },
  vazioArea: { flexGrow: 1, justifyContent: 'space-between', gap: espaco.x8 },
  sugestoes: { gap: espaco.x3 },
  linhaSugestoes: { flexDirection: 'row', gap: espaco.x2 },
  sugestao: { flex: 1, minWidth: 0, borderRadius: raio.r20, padding: espaco.x4, gap: espaco.x3, justifyContent: 'space-between' },
  linhaMensagem: { flexDirection: 'row', justifyContent: 'flex-start' },
  linhaUsuario: { justifyContent: 'flex-end' },
  balao: { maxWidth: '88%', paddingHorizontal: espaco.x4, paddingVertical: espaco.x3, borderRadius: raio.r20, gap: espaco.x2 },
  autor: { opacity: 0.72 },
  erroMensagem: { marginTop: espaco.x2 },
  cancelar: { minHeight: medida.botaoMedio, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: espaco.x5, borderRadius: raio.pilula, marginBottom: espaco.x2 },
  compositor: { paddingTop: espaco.x3, paddingHorizontal: espaco.x6 },
  campo: { flex: 1, minWidth: 0, minHeight: medida.botaoMedio, maxHeight: medida.campo * 3, paddingHorizontal: espaco.x3, paddingTop: espaco.x3, paddingBottom: espaco.x3, textAlignVertical: 'top' },
  enviar: { width: medida.botaoMedio, height: medida.botaoMedio, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
  desabilitado: { opacity: 0.4 },
});
