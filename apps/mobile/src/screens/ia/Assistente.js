import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, medida, raio, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useAssistenteIa } from '../../ia/useAssistenteIa';

export default function Assistente() {
  const tema = useTema();
  const insets = useSafeAreaInsets();
  const lista = useRef(null);
  const [rascunho, definirRascunho] = useState('');
  const chat = useAssistenteIa();
  const podeEnviar = chat.situacao === 'conectado' && !chat.gerando && rascunho.trim().length > 0;

  useEffect(() => {
    if (chat.mensagens.length) lista.current?.scrollToEnd({ animated: false });
  }, [chat.mensagens]);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/produtos');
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
      <View style={styles.cabecalho}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={voltar}
          style={[styles.botaoVoltar, { backgroundColor: tema.superficie }]}
        >
          <View style={[styles.chevron, { borderColor: tema.tinta }]} />
        </Pressable>
        <View style={styles.identidade}>
          <Text accessibilityRole="header" numberOfLines={1} style={[tipo.secao, { color: tema.tinta }]}>Thiago</Text>
          <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaSuave }]}>Assistente da Ergane</Text>
        </View>
        <View style={[styles.selo, { backgroundColor: tema.info[0] }]}>
          <Text style={[tipo.selo, { color: tema.info[1] }]}>Experimental</Text>
        </View>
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
          <View style={[styles.vazio, { backgroundColor: tema.superficie }]}>
            <Image source={require('../../../assets/brilhar.png')} style={[styles.iconeVazio, { tintColor: tema.info[1] }]} />
            <Text style={[tipo.secao, styles.tituloVazio, { color: tema.tinta }]}>Como posso ajudar?</Text>
            <Text style={[tipo.corpo, { color: tema.tintaSuave }]}>
              Converse sobre divulgação, organização e rotina do seu negócio. O Thiago ainda não consulta vendas, produtos ou outros dados reais da Ergane.
            </Text>
          </View>
        )}
        renderItem={({ item }) => <Mensagem item={item} tema={tema} />}
        onContentSizeChange={() => lista.current?.scrollToEnd({ animated: false })}
      />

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
        <TextInput
          accessibilityLabel="Mensagem para Thiago"
          accessibilityHint="Digite sua pergunta. O assistente não consulta dados reais do negócio."
          value={rascunho}
          onChangeText={definirRascunho}
          placeholder="Escreva sua mensagem"
          placeholderTextColor={tema.placeholder}
          multiline
          maxLength={2000}
          editable={chat.situacao === 'conectado'}
          returnKeyType="default"
          style={[styles.campo, tipo.corpo, { color: tema.tinta, backgroundColor: tema.superficie }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar mensagem"
          accessibilityState={{ disabled: !podeEnviar }}
          disabled={!podeEnviar}
          onPress={enviar}
          style={[styles.enviar, { backgroundColor: tema.cta }, !podeEnviar && styles.desabilitado]}
        >
          <Image source={require('../../../assets/brilhar.png')} style={[styles.iconeEnviar, { tintColor: tema.ctaTexto }]} />
        </Pressable>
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
        <Text style={[tipo.selo, styles.autor, { color: usuario ? tema.tintaSuave : tema.info[1] }]}>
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
        {item.estado === 'gerando' ? (
          <View style={styles.gerando}>
            <ActivityIndicator size="small" color={tema.info[1]} />
            <Text accessibilityLiveRegion="polite" style={[tipo.apoio, { color: tema.tintaSuave }]}>Thiago está respondendo…</Text>
          </View>
        ) : null}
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
  cabecalho: { minHeight: medida.cabecalho, flexDirection: 'row', alignItems: 'center', gap: espaco.x2, paddingHorizontal: espaco.x6, paddingVertical: espaco.x2 },
  botaoVoltar: { width: medida.botaoIcone, height: medida.botaoIcone, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
  chevron: { width: 10, height: 10, borderLeftWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '45deg' }], marginLeft: 4 },
  identidade: { flex: 1, minWidth: 0 },
  selo: { minHeight: medida.selo, paddingHorizontal: espaco.x3, borderRadius: raio.pilula, justifyContent: 'center' },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: espaco.x3, paddingHorizontal: espaco.x4, paddingVertical: espaco.x3, marginHorizontal: espaco.x6, marginBottom: espaco.x2, borderRadius: raio.r20 },
  textoAviso: { flex: 1, minWidth: 0 },
  acaoAviso: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
  lista: { flex: 1 },
  conteudoLista: { flexGrow: 1, paddingHorizontal: espaco.x6, paddingVertical: espaco.x4, gap: espaco.x3 },
  conteudoVazio: { justifyContent: 'center' },
  vazio: { padding: espaco.x6, borderRadius: raio.r28, alignItems: 'flex-start', gap: espaco.x3 },
  iconeVazio: { width: 24, height: 24, resizeMode: 'contain' },
  tituloVazio: { marginTop: espaco.x2 },
  linhaMensagem: { flexDirection: 'row', justifyContent: 'flex-start' },
  linhaUsuario: { justifyContent: 'flex-end' },
  balao: { maxWidth: '88%', paddingHorizontal: espaco.x4, paddingVertical: espaco.x3, borderRadius: raio.r20, gap: espaco.x2 },
  autor: { opacity: 0.72 },
  gerando: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, minHeight: medida.alvoMinimo },
  erroMensagem: { marginTop: espaco.x2 },
  cancelar: { minHeight: medida.botaoMedio, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: espaco.x5, borderRadius: raio.pilula, marginBottom: espaco.x2 },
  compositor: { flexDirection: 'row', alignItems: 'flex-end', gap: espaco.x2, paddingTop: espaco.x3, paddingHorizontal: espaco.x6 },
  campo: { flex: 1, minWidth: 0, minHeight: medida.campo, maxHeight: medida.campo * 3, borderRadius: raio.r26, paddingHorizontal: espaco.x5, paddingTop: espaco.x4, paddingBottom: espaco.x3, textAlignVertical: 'top' },
  enviar: { width: medida.botaoMedio, height: medida.botaoMedio, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
  iconeEnviar: { width: 20, height: 20, resizeMode: 'contain' },
  desabilitado: { opacity: 0.4 },
});
