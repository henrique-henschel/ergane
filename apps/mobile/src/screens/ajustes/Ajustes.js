import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { espaco, grade, marca, medida, numero, raio, sombra, temas, tipo } from '../../../theme';
import { PAGAMENTOS_PADRAO } from '../../services/preferenciasAjustes';
import { formatarCentavos } from '../../utils/dinheiro';
import { Botao, Campo, Icone } from '../acesso/componentes';

const APARENCIAS = [
  { id: 'sistema', rotulo: 'Sistema' },
  { id: 'claro', rotulo: 'Claro' },
  { id: 'escuro', rotulo: 'Escuro' },
];

const NAVEGACAO = [
  { id: 'inicio', rotulo: 'Início', icone: 'home' },
  { id: 'vender', rotulo: 'Vender', icone: 'sell' },
  { id: 'produtos', rotulo: 'Produtos', icone: 'box' },
  { id: 'analises', rotulo: 'Análises', icone: 'chart' },
  { id: 'ajustes', rotulo: 'Ajustes', icone: 'sliders' },
];

const PAPEIS = {
  PROPRIETARIO: 'Proprietário',
  ADMINISTRADOR: 'Administrador',
  FUNCIONARIO: 'Funcionário',
};

const ICONES_AJUSTES = {
  som: 'M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12',
  biometria: 'M4.1 11a8 8 0 0 1 15.8 0M8 19c-.9-1.9-1-4.4-1-7a5 5 0 0 1 10 0v3M11 20c-.7-2.2-1-4.4-1-8a2 2 0 0 1 4 0c0 2.9.2 5 .7 7',
};

function IconeAjuste({ nome, cor }) {
  const caminho = ICONES_AJUSTES[nome];
  if (!caminho) return <Icone nome={nome} cor={cor} />;

  return (
    <Svg width={medida.nav.icone} height={medida.nav.icone} viewBox="0 0 24 24" accessible={false}>
      <Path d={caminho} fill="none" stroke={cor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function Secao({ titulo, tema, children }) {
  return (
    <View style={styles.secao}>
      <Text accessibilityRole="header" style={[tipo.secao, { color: tema.tinta }]}>{titulo}</Text>
      <View style={[styles.grupo, { backgroundColor: tema.superficie }]}>{children}</View>
    </View>
  );
}

function Retorno({ tema, mensagem, erro, onTentar }) {
  const texto = erro
    ? (typeof erro === 'string' ? erro : erro.message || 'Não foi possível concluir esta ação.')
    : mensagem;
  if (!texto) return null;

  const [fundo, tinta] = erro ? tema.erro : tema.sucesso;
  return (
    <View style={[styles.retorno, { backgroundColor: fundo }]}>
      <Text accessibilityLiveRegion="polite" accessibilityRole={erro ? 'alert' : undefined} style={[tipo.apoio, { color: tinta }]}>
        {texto}
      </Text>
      {erro && onTentar && (
        <Pressable accessibilityRole="button" onPress={onTentar} style={styles.tentar}>
          <Text style={[tipo.apoioForte, { color: tinta }]}>Tentar novamente</Text>
        </Pressable>
      )}
    </View>
  );
}

function Perfil({ perfil, conta, tema, aoEditar, estado = {} }) {
  const nome = perfil?.nome?.trim();
  const partes = nome?.split(/\s+/) ?? [];
  const iniciais = [partes[0], partes.length > 1 ? partes.at(-1) : null]
    .filter(Boolean)
    .map((parte) => Array.from(parte)[0])
    .join('')
    .toLocaleUpperCase('pt-BR');
  const descricao = [PAPEIS[conta?.papel], conta?.nome].filter(Boolean).join(' · ');
  const desabilitado = estado.ocupado || estado.indisponivel || !aoEditar;

  return (
    <View style={[styles.perfil, { backgroundColor: tema.superficie }]}>
      <View style={styles.avatar} accessible={false}>
        {iniciais ? (
          <Text style={[tipo.secao, { color: marca.lime }]} numberOfLines={1}>{iniciais}</Text>
        ) : <Icone nome="user" cor={marca.limeSuave} />}
      </View>
      <View style={styles.flexivel}>
        <Text style={[tipo.corpoForte, { color: tema.tinta }]} numberOfLines={2}>{nome || 'Perfil'}</Text>
        {descricao ? <Text style={[tipo.apoio, { color: tema.tintaFraca }]} numberOfLines={2}>{descricao}</Text> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Editar perfil"
        accessibilityState={{ disabled: Boolean(desabilitado), busy: Boolean(estado.ocupado) }}
        disabled={desabilitado}
        onPress={aoEditar}
        style={styles.acaoPerfil}
      >
        <View style={[styles.editar, { backgroundColor: tema.preenchimento }]}>
          {estado.ocupado
            ? <ActivityIndicator size="small" color={tema.tinta} />
            : <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Editar</Text>}
        </View>
      </Pressable>
    </View>
  );
}

function PreviewTema({ opcao, selecionada, tema, onPress, bloqueada }) {
  const sistema = opcao.id === 'sistema';
  const amostra = opcao.id === 'escuro' ? temas.escuro : temas.claro;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selecionada, disabled: Boolean(bloqueada) }}
      disabled={bloqueada}
      onPress={onPress}
      style={styles.opcaoTema}
    >
      <View
        accessible={false}
        style={[
          styles.bordaPreview,
          { borderColor: selecionada ? marca.lime : tema.linha },
        ]}
      >
        <View style={[styles.preview, { backgroundColor: amostra.fundo }]}>
          {sistema && <View style={[styles.metadeEscura, { backgroundColor: temas.escuro.fundo }]} />}
          <View style={[styles.camera, { backgroundColor: temas.claro.tinta }]} />
          <View style={styles.previewConteudo} pointerEvents="none">
            <View style={styles.previewCard} />
            <View style={[styles.previewLinha, styles.previewLinhaLonga, { backgroundColor: amostra.interruptorOff }]} />
            <View style={[styles.previewLinha, styles.previewLinhaCurta, { backgroundColor: amostra.interruptorOff }]} />
            <View style={styles.previewBotao} />
          </View>
          {selecionada && (
            <View style={styles.selecaoPreview}>
              <Icone nome="check" cor={marca.forest} tamanho={tipo.selo.lineHeight} />
            </View>
          )}
        </View>
      </View>
      <Text
        maxFontSizeMultiplier={1.3}
        style={[selecionada ? tipo.corpoForte : tipo.corpo, styles.rotuloTema, { color: tema.tinta }]}
      >
        {opcao.rotulo}
      </Text>
    </Pressable>
  );
}

function SeletorTema({ tema, valor, aoAlterar, estado = {} }) {
  return (
    <>
      <View accessibilityRole="radiogroup" style={styles.opcoesTema}>
        {APARENCIAS.map((opcao) => (
          <PreviewTema
            key={opcao.id}
            opcao={opcao}
            selecionada={valor === opcao.id}
            tema={tema}
            onPress={() => aoAlterar?.(opcao.id)}
            bloqueada={estado.ocupado || estado.indisponivel || !aoAlterar}
          />
        ))}
      </View>
      {estado.explicacao && <Text style={[tipo.apoio, styles.explicacaoTema, { color: tema.tintaSuave }]}>{estado.explicacao}</Text>}
    </>
  );
}

function Interruptor({ ligado, tema }) {
  return (
    <View
      accessible={false}
      style={[
        styles.interruptor,
        { backgroundColor: ligado ? tema.interruptorOn : tema.interruptorOff, alignItems: ligado ? 'flex-end' : 'flex-start' },
      ]}
    >
      <View style={[styles.bolinha, { boxShadow: sombra[tema.nome].interruptor }]} />
    </View>
  );
}

function LinhaAjuste({ tema, rotulo, icone, valor, ligado, aoPressionar, estado = {}, primeira }) {
  const interruptor = ligado !== undefined;
  const bloqueado = estado.ocupado || estado.indisponivel || !aoPressionar;
  const explicacao = estado.explicacao;
  const conteudo = estado.ocupado ? (
    <ActivityIndicator size="small" color={tema.tinta} />
  ) : interruptor ? (
    <Interruptor ligado={ligado} tema={tema} />
  ) : (
    <View style={styles.valorLinha}>
      {valor != null && <Text style={[tipo.corpo, numero, styles.valor, { color: tema.tintaFraca }]} numberOfLines={1}>{valor}</Text>}
      {aoPressionar && <Icone nome="chev" tamanho={tipo.selo.lineHeight} cor={tema.tintaFraca} />}
    </View>
  );

  return (
    <View>
      {!primeira && <View style={[styles.divisor, { backgroundColor: tema.linha }]} />}
      <Pressable
        accessibilityRole={interruptor ? 'switch' : 'button'}
        accessibilityLabel={valor != null ? `${rotulo}, ${valor}` : rotulo}
        accessibilityHint={explicacao}
        aria-checked={interruptor ? ligado ?? undefined : undefined}
        accessibilityState={{
          disabled: Boolean(bloqueado),
          busy: Boolean(estado.ocupado),
        }}
        onPress={interruptor ? () => aoPressionar?.(!ligado) : aoPressionar}
        disabled={bloqueado}
        style={({ pressed }) => [styles.linha, pressed && { backgroundColor: tema.preenchimento }]}
      >
        {icone && <IconeAjuste nome={icone} cor={tema.tinta} />}
        <Text style={[tipo.corpo, styles.flexivel, { color: tema.tinta }]}>{rotulo}</Text>
        {conteudo}
      </Pressable>
      {explicacao && (interruptor || bloqueado) && (
        <Text style={[tipo.apoio, styles.explicacaoLinha, icone && styles.explicacaoComIcone, { color: tema.tintaSuave }]}>
          {explicacao}
        </Text>
      )}
    </View>
  );
}

function BarraAjustes({ tema, onNavegar, insets, aplicarAreaSegura }) {
  const laterais = aplicarAreaSegura ? insets : { left: 0, right: 0 };
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.nav,
        {
          bottom: Math.max(insets.bottom, espaco.x4),
          left: laterais.left + grade.margem,
          right: laterais.right + grade.margem,
          backgroundColor: tema.navFundo,
          borderColor: tema.preenchimento,
          boxShadow: sombra[tema.nome].nav,
        },
      ]}
    >
      {NAVEGACAO.map(({ id, rotulo, icone }) => {
        const ativa = id === 'ajustes';
        const tinta = ativa ? tema.destaqueTexto : tema.navInativo;

        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: ativa }}
            onPress={() => onNavegar(id)}
            style={[styles.aba, ativa && { backgroundColor: tema.destaque }]}
          >
            <Icone nome={icone} cor={tinta} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[ativa ? tipo.navAtivo : tipo.nav, { color: tinta }]}>
              {rotulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Ajustes({
  tema,
  carregando = false,
  erro,
  mensagem,
  aoRecarregar,
  perfil,
  conta,
  preferencias = {},
  dispositivosAtivos,
  totalEquipe,
  acoes = {},
  estados = {},
  onNavegar,
  aplicarAreaSegura = true,
}) {
  const insets = useSafeAreaInsets();
  const linha = (id, rotulo, icone, extras = {}) => (
    <LinhaAjuste tema={tema} rotulo={rotulo} icone={icone} aoPressionar={acoes[id]} estado={estados[id]} {...extras} />
  );
  const saldoMeta = preferencias.metaDiaCentavos;
  const prazoDesfazer = preferencias.tempoDesfazerSegundos;
  const quantidadeEquipe = totalEquipe == null ? null : `${totalEquipe} ${totalEquipe === 1 ? 'pessoa' : 'pessoas'}`;
  const quantidadeDispositivos = dispositivosAtivos == null ? null : `${dispositivosAtivos} ${dispositivosAtivos === 1 ? 'ativo' : 'ativos'}`;
  const podeSair = Boolean(acoes.sair && !estados.sair?.ocupado && !estados.sair?.indisponivel);
  const pagamento = PAGAMENTOS_PADRAO.find(({ valor }) => valor === preferencias.pagamentoPadrao);
  return (
    <View style={[styles.tela, { backgroundColor: tema.fundo }]}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: espaco.x2 + (aplicarAreaSegura ? insets.top : 0),
          paddingLeft: grade.margem + (aplicarAreaSegura ? insets.left : 0),
          paddingRight: grade.margem + (aplicarAreaSegura ? insets.right : 0),
          paddingBottom: onNavegar ? grade.rodapeComNav : Math.max(insets.bottom, espaco.x6),
        }}
      >
        <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>Ajustes</Text>
        {carregando && !perfil ? (
          <View accessibilityLabel="Carregando perfil" accessibilityState={{ busy: true }} accessible style={[styles.perfil, { backgroundColor: tema.elevada }]} />
        ) : <Perfil tema={tema} perfil={perfil} conta={conta} aoEditar={acoes.editarPerfil} estado={estados.editarPerfil} />}
        {(erro || mensagem) && (
          <View style={styles.retornoInicial}>
            <Retorno tema={tema} erro={erro} mensagem={mensagem} onTentar={aoRecarregar} />
          </View>
        )}

        <Secao tema={tema} titulo="Aparência">
          <SeletorTema tema={tema} valor={preferencias.aparencia} aoAlterar={acoes.aparencia} estado={estados.aparencia} />
        </Secao>

        {acoes.thiago && (
          <Secao tema={tema} titulo="Thiago">
            {linha('thiago', 'Como o Thiago responde', 'sliders', { primeira: true, valor: preferencias.estiloThiago })}
          </Secao>
        )}

        <Secao tema={tema} titulo="Vendas">
          {linha('somVenda', 'Som ao registrar venda', 'som', { primeira: true, ligado: preferencias.somVenda ?? null })}
          {linha('pagamentoPadrao', 'Pagamento padrão', 'pix', { valor: pagamento?.rotulo })}
          {linha('metaDia', 'Meta do dia', 'target', { valor: saldoMeta == null ? null : formatarCentavos(saldoMeta) })}
          {linha('tempoDesfazer', 'Tempo para desfazer', 'undo', { valor: prazoDesfazer == null ? null : `${prazoDesfazer} s` })}
        </Secao>

        <Secao tema={tema} titulo="Negócio">
          {linha('dadosNegocio', 'Dados do negócio', 'store', { primeira: true, valor: conta?.nome })}
          {linha('equipe', 'Equipe e permissões', 'team', { valor: quantidadeEquipe })}
          {linha('resumoDiario', 'Resumo diário no fim do dia', 'order', { ligado: preferencias.resumoDiario ?? null })}
        </Secao>

        <Secao tema={tema} titulo="Segurança">
          {linha('biometria', 'Entrar com biometria', 'biometria', { primeira: true, ligado: preferencias.biometria ?? null })}
          {linha('dispositivos', 'Seus dispositivos', 'phone', { valor: quantidadeDispositivos })}
        </Secao>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !podeSair, busy: Boolean(estados.sair?.ocupado) }}
          disabled={!podeSair}
          onPress={acoes.sair}
          style={({ pressed }) => [styles.sair, { backgroundColor: pressed ? tema.elevada : tema.superficie }]}
        >
          {estados.sair?.ocupado ? <ActivityIndicator color={tema.textoErro} /> : (
            <Text style={[tipo.corpoForte, { color: tema.textoErro }]}>Sair deste dispositivo</Text>
          )}
        </Pressable>
      </ScrollView>
      {onNavegar && <BarraAjustes tema={tema} onNavegar={onNavegar} insets={insets} aplicarAreaSegura={aplicarAreaSegura} />}
    </View>
  );
}

export function DetalheAjuste({
  tema,
  titulo,
  descricao,
  campos = [],
  opcoes = [],
  interruptores = [],
  itens = [],
  textoConfirmar,
  ocupado = false,
  erro,
  aoConfirmar,
  aoFechar,
  aoAtualizar,
  children,
}) {
  const insets = useSafeAreaInsets();
  function fechar() {
    if (!ocupado) aoFechar?.();
  }

  return (
    <Modal transparent visible onRequestClose={fechar} animationType="none">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.camadaModal, { backgroundColor: tema.sobreposicao }]}
      >
        <Pressable accessible={false} onPress={fechar} style={StyleSheet.absoluteFill} />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: tema.fundo,
              marginLeft: insets.left,
              marginRight: insets.right,
              marginTop: insets.top,
              paddingBottom: Math.max(insets.bottom, espaco.x6),
            },
          ]}
        >
          <View style={[styles.alca, { backgroundColor: tema.alcaSheet }]} />
          <View style={styles.cabecalhoModal}>
            <Text accessibilityRole="header" style={[tipo.secao, styles.flexivel, { color: tema.tinta }]}>{titulo}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              accessibilityState={{ disabled: ocupado }}
              disabled={ocupado}
              onPress={fechar}
              style={[styles.fechar, { backgroundColor: tema.superficie }]}
            >
              <Icone nome="close" cor={tema.tinta} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.rolagemModal} contentContainerStyle={styles.conteudoModal}>
            {descricao && <Text style={[tipo.corpo, { color: tema.tintaSuave }]}>{descricao}</Text>}
            {ocupado && !aoConfirmar && <ActivityIndicator accessibilityLabel="Carregando" color={tema.tinta} />}
            <Retorno tema={tema} erro={erro} onTentar={aoAtualizar} />
            {campos.map(({ id, rotulo, valor, aoAlterar, somenteLeitura, ...entrada }) => (
              <Campo
                key={id}
                rotulo={rotulo}
                value={valor ?? ''}
                onChangeText={aoAlterar}
                editable={!ocupado && !somenteLeitura}
                {...entrada}
              />
            ))}
            {opcoes.map(({ id, rotulo, descricao: nota, selecionado, aoPressionar, desabilitado }) => (
              <Pressable
                key={id}
                accessibilityRole="radio"
                aria-checked={Boolean(selecionado)}
                accessibilityState={{ disabled: ocupado || Boolean(desabilitado) }}
                disabled={ocupado || desabilitado}
                onPress={aoPressionar}
                style={[styles.opcaoModal, { backgroundColor: tema.superficie }]}
              >
                <View style={styles.flexivel}>
                  <Text style={[tipo.corpoForte, { color: tema.tinta }]}>{rotulo}</Text>
                  {nota && <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{nota}</Text>}
                </View>
                {selecionado && <Icone nome="check" cor={tema.link} />}
              </Pressable>
            ))}
            {interruptores.length > 0 && (
              <View style={[styles.grupo, { backgroundColor: tema.superficie }]}>
                {interruptores.map(({ id, descricao, ...interruptor }, indice) => (
                  <LinhaAjuste
                    key={id}
                    tema={tema}
                    primeira={indice === 0}
                    estado={{ indisponivel: ocupado, explicacao: descricao }}
                    {...interruptor}
                  />
                ))}
              </View>
            )}
            {itens.map(({ id, rotulo, descricao: nota, icone, valor, acao, aoPressionar, desabilitado }) => {
              const Componente = aoPressionar ? Pressable : View;
              return (
                <Componente
                  key={id}
                  accessibilityRole={aoPressionar ? 'button' : undefined}
                  accessibilityState={aoPressionar ? { disabled: ocupado || Boolean(desabilitado) } : undefined}
                  disabled={ocupado || desabilitado}
                  onPress={aoPressionar}
                  style={[styles.opcaoModal, { backgroundColor: tema.superficie }]}
                >
                  {icone && <IconeAjuste nome={icone} cor={tema.tinta} />}
                  <View style={styles.flexivel}>
                    <Text style={[tipo.corpoForte, { color: tema.tinta }]}>{rotulo}</Text>
                    {nota && <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{nota}</Text>}
                  </View>
                  {valor && <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{valor}</Text>}
                  {acao && <Text style={[tipo.apoioForte, { color: tema.link }]}>{acao}</Text>}
                </Componente>
              );
            })}
            {children}
          </ScrollView>
          {aoConfirmar && textoConfirmar && (
            <Botao carregando={ocupado} onPress={aoConfirmar}>{textoConfirmar}</Botao>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  flexivel: { flex: 1, minWidth: 0 },
  perfil: {
    minHeight: medida.botao + espaco.x8,
    marginTop: espaco.x6,
    borderRadius: raio.r28,
    padding: espaco.x4,
    gap: espaco.x4,
    alignItems: 'center',
    flexDirection: 'row',
  },
  avatar: {
    width: medida.botao,
    height: medida.botao,
    borderRadius: raio.r28,
    backgroundColor: marca.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acaoPerfil: { minHeight: medida.alvoMinimo, justifyContent: 'center' },
  editar: { paddingVertical: espaco.x2, paddingHorizontal: espaco.x3, borderRadius: raio.r12 },
  retornoInicial: { marginTop: espaco.x4 },
  retorno: { padding: espaco.x4, borderRadius: raio.r20 },
  tentar: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
  secao: { marginTop: espaco.x10, gap: espaco.x3 },
  grupo: { borderRadius: raio.r28, overflow: 'hidden' },
  opcoesTema: { flexDirection: 'row', padding: espaco.x4, gap: espaco.x4 },
  opcaoTema: { flex: 1, minWidth: 0, gap: espaco.x3, alignItems: 'stretch' },
  bordaPreview: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: medida.nav.item + espaco.x10,
    borderWidth: 2,
    borderRadius: raio.r20,
    padding: StyleSheet.hairlineWidth,
    aspectRatio: 92 / 120,
  },
  preview: { flex: 1, borderRadius: raio.r14, overflow: 'hidden', alignItems: 'center' },
  metadeEscura: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '50%' },
  camera: { marginTop: espaco.x2, width: '32%', height: espaco.x1 + StyleSheet.hairlineWidth, borderRadius: raio.pilula },
  previewConteudo: { paddingHorizontal: espaco.x2, width: '100%', marginTop: espaco.x2, gap: espaco.x1, flex: 1 },
  previewCard: { flex: 1, maxHeight: espaco.x6, backgroundColor: marca.forest, borderRadius: espaco.x2, marginBottom: espaco.x1 },
  previewLinha: { borderRadius: raio.pilula, height: espaco.x1 + StyleSheet.hairlineWidth },
  previewLinhaLonga: { width: '76%' },
  previewLinhaCurta: { width: '52%' },
  previewBotao: { backgroundColor: marca.lime, height: tipo.selo.lineHeight, borderRadius: raio.pilula, marginTop: 'auto', marginBottom: espaco.x2 },
  selecaoPreview: {
    position: 'absolute',
    left: espaco.x1,
    bottom: espaco.x1,
    backgroundColor: marca.lime,
    borderRadius: raio.pilula,
    height: medida.selo,
    width: medida.selo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotuloTema: { textAlign: 'center' },
  explicacaoTema: { paddingHorizontal: espaco.x4, paddingBottom: espaco.x3 },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: espaco.x4,
    paddingVertical: espaco.x2,
    minHeight: medida.botao,
    gap: espaco.x4,
  },
  divisor: { height: StyleSheet.hairlineWidth, marginLeft: espaco.x8 + medida.nav.icone },
  valorLinha: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, maxWidth: '42%' },
  valor: { flexShrink: 1, textAlign: 'right' },
  explicacaoLinha: { marginHorizontal: espaco.x4, marginBottom: espaco.x3 },
  explicacaoComIcone: { marginLeft: espaco.x8 + medida.nav.icone },
  interruptor: {
    width: medida.interruptor.largura,
    height: medida.interruptor.altura,
    borderRadius: raio.pilula,
    justifyContent: 'center',
    paddingHorizontal: (medida.interruptor.altura - medida.interruptor.botao) / 2,
  },
  bolinha: {
    width: medida.interruptor.botao,
    height: medida.interruptor.botao,
    borderRadius: raio.pilula,
    backgroundColor: temas.claro.superficie,
  },
  sair: {
    marginTop: espaco.x10,
    minHeight: medida.botao,
    paddingHorizontal: espaco.x4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raio.r28,
  },
  nav: {
    position: 'absolute',
    height: medida.nav.altura,
    paddingHorizontal: espaco.x1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: raio.r32,
    borderWidth: StyleSheet.hairlineWidth,
  },
  aba: {
    flex: 1,
    minWidth: 0,
    height: medida.nav.item,
    borderRadius: raio.r26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  camadaModal: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: medida.sheet.raio,
    borderTopRightRadius: medida.sheet.raio,
    paddingTop: espaco.x3,
    paddingHorizontal: medida.sheet.padding,
    gap: espaco.x4,
  },
  alca: {
    alignSelf: 'center',
    width: medida.sheet.alca.largura,
    height: medida.sheet.alca.altura,
    borderRadius: raio.pilula,
  },
  cabecalhoModal: { flexDirection: 'row', alignItems: 'center', gap: espaco.x3 },
  fechar: {
    width: medida.botaoIcone,
    height: medida.botaoIcone,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raio.r24,
  },
  rolagemModal: { flexGrow: 0, flexShrink: 1 },
  conteudoModal: { gap: espaco.x3 },
  opcaoModal: {
    minHeight: medida.linha,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.x3,
    borderRadius: raio.r20,
    padding: espaco.x4,
  },
});
