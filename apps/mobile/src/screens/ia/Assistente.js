import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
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
import { espaco, marca, medida, opacidade, raio, temas, tipo } from '../../../theme';
import { Avatar } from '../../components/Midia';
import { Entrada } from '../../components/Movimento';
import { BotaoIcone } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';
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
  const nomeCompleto = perfil.dados?.nome?.trim();
  const nome = nomeCompleto?.split(/\s+/)[0];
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
        <BotaoIcone nome="back" rotulo="Voltar" variante="imersiva" onPress={voltar} />
        <Text accessibilityRole="header" numberOfLines={1} style={[styles.identidade, tipo.secao, { color: tema.tinta }]}>
          {chat.mensagens.length ? 'Thiago' : ''}
        </Text>
        {nomeCompleto ? <Avatar nome={nomeCompleto} destaque tamanho={medida.botaoIcone} tema={tema} /> : null}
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
              <Tocavel
                accessibilityRole="button"
                accessibilityLabel="Tentar conectar ao assistente novamente"
                onPress={chat.reconectar}
                escala={false}
                style={styles.acaoAviso}
              >
                <Text style={[tipo.apoioForte, { color: tema.atencao[1] }]}>Tentar de novo</Text>
              </Tocavel>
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
            <Entrada>
              <Text style={[tipo.titulo, { color: tema.tinta }]}>
                {nome ? <>Olá, <Text style={{ color: marca.lavanda }}>{nome}</Text>{'\n'}</> : null}Como posso ajudar?
              </Text>
            </Entrada>
            <View style={styles.sugestoes}>
              <View style={styles.marca}>
                <LinearGradient colors={[marca.roxo, marca.limeSuave]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.marcaIcone}>
                  <Icone nome="spark" cor={tema.tinta} tamanho={medida.icone.pequeno} traco={medida.traco.produto} />
                </LinearGradient>
                <Text style={[tipo.secao, { color: tema.tinta }]}>Thiago</Text>
                <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>· assistente da Ergane</Text>
              </View>
              <View style={styles.linhaSugestoes}>
                {SUGESTOES.map((sugestao, indice) => (
                  <Entrada key={sugestao} indice={indice + 1} style={styles.colunaSugestao}>
                    <Tocavel accessibilityRole="button" haptico
                      accessibilityState={{ disabled: chat.situacao !== 'conectado' }}
                      disabled={chat.situacao !== 'conectado'}
                      onPress={() => { definirRascunho(sugestao); campo.current?.focus(); }}
                      style={[styles.sugestao, { backgroundColor: tema.superficie }]}>
                      <Text style={[tipo.corpo, { color: tema.tinta }]}>{sugestao}</Text>
                      <View style={[styles.iconeSugestao, { backgroundColor: tema.elevada }]}>
                        <Icone nome={indice === 0 ? 'chart' : 'box'} cor={tema.tinta} tamanho={medida.icone.pequeno} />
                      </View>
                    </Tocavel>
                  </Entrada>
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
        <Tocavel
          accessibilityRole="button"
          accessibilityLabel="Cancelar resposta do Thiago"
          onPress={chat.cancelar}
          style={[styles.cancelar, { backgroundColor: tema.info[0] }]}
        >
          <Text style={[tipo.apoioForte, { color: tema.info[1] }]}>Cancelar resposta</Text>
        </Tocavel>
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
        <Tocavel
          accessibilityRole="button"
          accessibilityLabel="Enviar mensagem"
          accessibilityState={{ disabled: !podeEnviar }}
          disabled={!podeEnviar}
          haptico
          onPress={enviar}
          style={[styles.enviar, { backgroundColor: tema.cta }, !podeEnviar && styles.desabilitado]}
        >
          <Icone nome="send" cor={tema.ctaTexto} traco={medida.traco.botao} />
        </Tocavel>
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
  cabecalho: { minHeight: medida.cabecalho, flexDirection: 'row', alignItems: 'center', gap: espaco.x2, paddingHorizontal: espaco.x6 },
  identidade: { flex: 1, minWidth: 0 },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: espaco.x3, paddingHorizontal: espaco.x4, paddingVertical: espaco.x3, marginHorizontal: espaco.x6, marginBottom: espaco.x2, borderRadius: raio.r20 },
  textoAviso: { flex: 1, minWidth: 0 },
  acaoAviso: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
  lista: { flex: 1 },
  conteudoLista: { flexGrow: 1, paddingHorizontal: espaco.x6, paddingTop: espaco.x4, paddingBottom: medida.botao + espaco.x4, gap: espaco.x3 },
  conteudoVazio: { paddingTop: espaco.x10 },
  vazioArea: { flexGrow: 1, justifyContent: 'space-between', gap: espaco.x8 },
  sugestoes: { gap: espaco.x3 },
  linhaSugestoes: { flexDirection: 'row', gap: espaco.x4 },
  colunaSugestao: { flex: 1, minWidth: 0 },
  sugestao: { flex: 1, borderRadius: raio.r28, padding: espaco.x4, gap: espaco.x6, justifyContent: 'space-between', minHeight: medida.linha * 2 },
  iconeSugestao: { width: espaco.x8, height: espaco.x8, borderRadius: espaco.x4, alignItems: 'center', justifyContent: 'center' },
  marca: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  marcaIcone: { width: espaco.x6 + espaco.x1, height: espaco.x6 + espaco.x1, borderRadius: raio.r12 - espaco.x1, alignItems: 'center', justifyContent: 'center' },
  linhaMensagem: { flexDirection: 'row', justifyContent: 'flex-start' },
  linhaUsuario: { justifyContent: 'flex-end' },
  balao: { maxWidth: '88%', paddingHorizontal: espaco.x4, paddingVertical: espaco.x3, borderRadius: raio.r20, gap: espaco.x2 },
  autor: { opacity: 0.72 },
  erroMensagem: { marginTop: espaco.x2 },
  cancelar: { minHeight: medida.botaoMedio, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: espaco.x5, borderRadius: raio.pilula, marginBottom: espaco.x2 },
  compositor: { paddingTop: espaco.x3, paddingHorizontal: espaco.x6 },
  campo: { flex: 1, minWidth: 0, minHeight: medida.botaoMedio, maxHeight: medida.campo * 3, paddingHorizontal: espaco.x3, paddingTop: espaco.x3, paddingBottom: espaco.x3, textAlignVertical: 'top' },
  enviar: { width: medida.botaoMedio, height: medida.botaoMedio, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
  desabilitado: { opacity: opacidade.desabilitado },
});
