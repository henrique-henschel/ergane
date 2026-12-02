import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { acesso, espaco, grade, marca, medida, opacidade, raio, tipo } from '../../../theme';
import { Tocavel } from '../../components/Tocavel';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { ICONES_PRODUTO, ICONES_UI } from './icones';

export function useTemaAcesso() {
  return useTema();
}

export function useOperacao() {
  const emAndamento = useRef(false);
  const montado = useRef(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  async function executar(acao) {
    // O bloqueio é síncrono, antes de a interface refletir o estado de envio.
    if (emAndamento.current) return;
    emAndamento.current = true;
    setCarregando(true);
    setErro(null);

    try {
      await acao();
    } catch (falha) {
      if (montado.current) setErro(falha);
    } finally {
      emAndamento.current = false;
      if (montado.current) setCarregando(false);
    }
  }

  return { carregando, erro, executar, limparErro: () => setErro(null) };
}

export function Icone({ nome, cor, tamanho = medida.icone.padrao, traco = medida.traco.padrao }) {
  const caminho = ICONES_UI[nome] ?? ICONES_PRODUTO[nome];
  if (!caminho) return null;
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24"
      accessible={Platform.OS === 'web' ? undefined : false} aria-hidden="true" pointerEvents="none">
      <Path
        d={caminho}
        fill="none"
        stroke={cor}
        strokeWidth={traco}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function TelaAcesso({ children, rodape, cor, onVoltar, rolagem = true, bloqueiaVoltar = false }) {
  const tema = useTemaAcesso();
  const insets = useSafeAreaInsets();
  const estiloArea = {
    paddingTop: insets.top,
    paddingBottom: Math.max(insets.bottom, espaco.x6),
    paddingLeft: insets.left + grade.margem,
    paddingRight: insets.right + grade.margem,
  };
  const conteudo = (
    <>
      {onVoltar && <BotaoVoltar onPress={onVoltar} desabilitado={bloqueiaVoltar} />}
      {children}
      {rodape && <View style={styles.rodape}>{rodape}</View>}
    </>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.tela, { backgroundColor: cor ?? tema.fundo }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {rolagem ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.area, estiloArea]}
        >
          {conteudo}
        </ScrollView>
      ) : (
        <View style={[styles.tela, estiloArea]}>{conteudo}</View>
      )}
    </KeyboardAvoidingView>
  );
}

function BotaoVoltar({ onPress, desabilitado }) {
  const tema = useTemaAcesso();
  return (
    <Tocavel
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={[styles.voltar, { backgroundColor: tema.superficie }, desabilitado && styles.desabilitado]}
    >
      <Icone nome="back" cor={tema.tinta} traco={medida.traco.cabecalho} />
    </Tocavel>
  );
}

export function Titulo({ titulo, subtitulo }) {
  const tema = useTemaAcesso();
  return (
    <View style={styles.tituloBloco}>
      <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>
        {titulo}
      </Text>
      {subtitulo && <Text style={[tipo.corpo, { color: tema.tintaSuave }]}>{subtitulo}</Text>}
    </View>
  );
}

export function coresDoBotao(tema, variante) {
  return {
    principal: [tema.cta, tema.ctaTexto, tema.ctaIcone],
    destaque: [tema.destaque, tema.destaqueTexto, tema.destaqueTexto],
    secundario: [tema.superficie, tema.tinta, tema.tinta],
    suave: [tema.preenchimento, tema.tinta, tema.tinta],
    risco: [tema.erro[0], tema.textoErro, tema.textoErro],
    texto: ['transparent', tema.tintaSuave, tema.tintaSuave],
    contorno: [marca.forest, acesso.marcaTexto, acesso.marcaTexto],
  }[variante];
}

/**
 * Botão do V4. Variantes: principal, destaque, secundario, suave, risco, texto, contorno.
 * `tamanho`: 'grande' (56) ou 'medio' (48). `ajustado` encolhe à largura do conteúdo.
 */
export function Botao({
  children,
  onPress,
  variante = 'principal',
  icone,
  carregando = false,
  desabilitado = false,
  tamanho = 'grande',
  ajustado = false,
  rotulo,
  haptico,
}) {
  const tema = useTemaAcesso();
  const [fundo, tinta, tintaIcone] = coresDoBotao(tema, variante);
  const desativado = desabilitado || carregando;
  const altura = tamanho === 'medio' ? medida.botaoMedio : medida.botao;

  return (
    <Tocavel
      accessibilityRole="button"
      accessibilityLabel={rotulo ?? (typeof children === 'string' ? children : undefined)}
      accessibilityState={{ disabled: desativado, busy: carregando }}
      disabled={desativado}
      onPress={onPress}
      haptico={haptico}
      style={[
        styles.botao,
        { backgroundColor: fundo, minHeight: altura, borderRadius: altura / 2 },
        ajustado && styles.botaoAjustado,
        variante === 'contorno' && styles.botaoContorno,
        desabilitado && styles.desabilitado,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={tinta} />
      ) : (
        <>
          {icone && <Icone nome={icone} cor={tintaIcone} tamanho={medida.icone.botao} traco={medida.traco.botao} />}
          <Text numberOfLines={1} style={[tamanho === 'medio' ? tipo.apoioForte : tipo.corpoForte, styles.botaoTexto, { color: tinta }]}>
            {children}
          </Text>
        </>
      )}
    </Tocavel>
  );
}

export function Campo({
  rotulo, erro, ajuda, senha, inputRef, prefixo, sufixo, obrigatorio, opcional, multiline, fundo, ...entrada
}) {
  const tema = useTemaAcesso();
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [emFoco, setEmFoco] = useState(false);
  return (
    <View style={styles.campoBloco}>
      {rotulo ? (
        <Text style={[tipo.apoioForte, { color: tema.tinta }]}>
          {rotulo}
          {obrigatorio && <Text style={{ color: tema.textoErro }}> *</Text>}
          {opcional && <Text style={[tipo.apoio, { color: tema.tintaFraca }]}> (opcional)</Text>}
        </Text>
      ) : null}
      <View
        style={[
          styles.campo,
          multiline && styles.campoMultilinha,
          { backgroundColor: fundo ?? tema.superficie },
        ]}
      >
        {prefixo && <Text style={[tipo.corpoForte, { color: tema.tintaFraca }]}>{prefixo}</Text>}
        <TextInput
          {...entrada}
          multiline={multiline}
          ref={inputRef}
          accessibilityLabel={entrada.accessibilityLabel ?? rotulo}
          style={[tipo.corpo, styles.campoTexto, multiline && styles.campoTextoMultilinha, { color: tema.tinta }]}
          placeholderTextColor={tema.placeholder}
          secureTextEntry={Boolean(senha && !senhaVisivel)}
          onFocus={(evento) => { setEmFoco(true); entrada.onFocus?.(evento); }}
          onBlur={(evento) => { setEmFoco(false); entrada.onBlur?.(evento); }}
        />
        {sufixo && <Text style={[tipo.apoioForte, { color: tema.tintaFraca }]}>{sufixo}</Text>}
        {senha && (
          <Tocavel
            escala={false}
            style={styles.exibirSenha}
            accessibilityRole="button"
            accessibilityLabel={senhaVisivel ? 'Ocultar senha' : 'Mostrar senha'}
            onPress={() => setSenhaVisivel((visivel) => !visivel)}
          >
            <Icone nome={senhaVisivel ? 'eyeOff' : 'eye'} cor={tema.tintaSuave} />
          </Tocavel>
        )}
        {(erro || emFoco) && (
          <View pointerEvents="none" style={[styles.campoBorda, multiline && styles.campoBordaMultilinha,
            { borderColor: erro ? tema.textoErro : tema.tinta }]} />
        )}
      </View>
      {erro ? (
        <Text accessibilityLiveRegion="polite" style={[tipo.apoioForte, { color: tema.textoErro }]}>
          {erro}
        </Text>
      ) : (
        ajuda && <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>{ajuda}</Text>
      )}
    </View>
  );
}

export function Nota({ children, tipoNota = 'info' }) {
  const tema = useTemaAcesso();
  const [fundo, tinta] = tema[tipoNota];
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole={tipoNota === 'erro' ? 'alert' : undefined}
      style={[styles.nota, { backgroundColor: fundo }]}
    >
      <Icone nome={tipoNota === 'erro' ? 'alert' : 'info'} cor={tinta} />
      <Text style={[tipo.apoio, styles.notaTexto, { color: tinta }]}>{children}</Text>
    </View>
  );
}

export function ErroOperacao({ erro, alternativa }) {
  if (!erro) return null;
  return <Nota tipoNota="erro">{erro.message || alternativa}</Nota>;
}

export function EtapasCadastro({ etapa }) {
  const tema = useTemaAcesso();
  return (
    <View
      accessible
      accessibilityLabel={`Etapa ${etapa} de 2`}
      style={styles.etapas}
    >
      <View style={[styles.etapa, { backgroundColor: tema.tinta }]} />
      <View
        style={[
          styles.etapa,
          { backgroundColor: etapa === 2 ? tema.tinta : tema.interruptorOff },
        ]}
      />
      <Text style={[tipo.apoioForte, { color: tema.tintaFraca }]}>{etapa} de 2</Text>
    </View>
  );
}

export function AvatarNegocio({ nome, grande = false }) {
  const iniciais = nome?.trim().split(/\s+/).slice(0, 2)
    .map((palavra) => Array.from(palavra)[0]).join('').toLocaleUpperCase('pt-BR');
  const tamanho = grande ? acesso.avatarGrande : medida.avatar;
  return (
    <View style={[styles.avatar, { width: tamanho, height: tamanho }]} importantForAccessibility="no">
      {iniciais ? (
        <Text style={[grande ? tipo.secao : tipo.apoioForte, styles.avatarTexto]} maxFontSizeMultiplier={1.3}>
          {iniciais}
        </Text>
      ) : (
        <Icone nome="store" cor={marca.limeSuave} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  area: { flexGrow: 1 },
  rodape: { marginTop: 'auto', paddingTop: espaco.x8, gap: espaco.x3 },
  voltar: {
    width: medida.botaoIcone,
    height: medida.botaoIcone,
    borderRadius: raio.pilula,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tituloBloco: { marginTop: espaco.x4, gap: espaco.x2, marginBottom: espaco.x6 },
  botao: {
    minHeight: medida.botao,
    borderRadius: raio.pilula,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: espaco.x2,
    paddingHorizontal: medida.botaoPadding,
    paddingVertical: espaco.x3,
  },
  botaoAjustado: { alignSelf: 'flex-start' },
  botaoContorno: { borderWidth: 1, borderColor: acesso.marcaContorno },
  botaoTexto: { textAlign: 'center', flexShrink: 1 },
  desabilitado: { opacity: opacidade.desabilitado },
  campoBloco: { gap: espaco.x2 },
  campo: {
    minHeight: medida.campo,
    borderRadius: raio.r26,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: espaco.x5,
    gap: espaco.x2,
  },
  campoMultilinha: { alignItems: 'flex-start', borderRadius: raio.r20, minHeight: medida.campoMultilinha },
  campoTexto: { flex: 1, minWidth: 0, paddingVertical: espaco.x3, paddingHorizontal: 0 },
  campoTextoMultilinha: { textAlignVertical: 'top', minHeight: medida.campoMultilinha },
  campoBorda: { ...StyleSheet.absoluteFillObject, borderRadius: raio.r26, borderWidth: medida.bordaFoco },
  campoBordaMultilinha: { borderRadius: raio.r20 },
  exibirSenha: {
    width: medida.alvoMinimo,
    minHeight: medida.alvoMinimo,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -espaco.x3,
  },
  nota: { flexDirection: 'row', gap: espaco.x3, borderRadius: raio.r20, padding: espaco.x4 },
  notaTexto: { flex: 1, minWidth: 0 },
  etapas: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, marginTop: espaco.x4 },
  etapa: { height: espaco.x1, borderRadius: raio.pilula, flex: 1 },
  avatar: {
    backgroundColor: marca.forest,
    borderRadius: raio.pilula,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: { color: marca.limeSuave },
});
