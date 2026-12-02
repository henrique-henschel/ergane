import { useState as useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BarraNavegacao from '../../components/BarraNavegacao';
import { Interruptor } from '../../components/Controles';
import { Avatar } from '../../components/Midia';
import { Entrada } from '../../components/Movimento';
import { FolhaV4 } from '../../components/TelaV4';
import { Tocavel } from '../../components/Tocavel';

import { espaco, grade, marca, medida, numero, raio, temas, tipo } from '../../../theme';
import { PAGAMENTOS_PADRAO } from '../../services/preferenciasAjustes';
import { formatarCentavos } from '../../utils/dinheiro';
import { Botao, Campo, Icone, TelaAcesso, useOperacao } from '../acesso/componentes';

const APARENCIAS = [
  { id: 'sistema', rotulo: 'Sistema' },
  { id: 'claro', rotulo: 'Claro' },
  { id: 'escuro', rotulo: 'Escuro' },
];

const PAPEIS = {
  PROPRIETARIO: 'Proprietário',
  ADMINISTRADOR: 'Administrador',
  FUNCIONARIO: 'Funcionário',
};

function Secao({ titulo, tema, children, indice = 0 }) {
  return (
    <Entrada indice={indice} style={styles.secao}>
      <Text accessibilityRole="header" style={[tipo.secao, { color: tema.tinta }]}>{titulo}</Text>
      <View style={[styles.grupo, { backgroundColor: tema.superficie }]}>{children}</View>
    </Entrada>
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
        <Tocavel accessibilityRole="button" onPress={onTentar} style={styles.tentar} escala={false}>
          <Text style={[tipo.apoioForte, { color: tinta }]}>Tentar de novo</Text>
        </Tocavel>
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
      {iniciais ? <Avatar nome={nome} destaque tamanho={medida.botao} /> : (
        <View style={styles.avatar} accessible={false}><Icone nome="user" cor={marca.limeSuave} /></View>
      )}
      <View style={styles.flexivel}>
        <Text style={[tipo.corpoForte, { color: tema.tinta }]} numberOfLines={2}>{nome || 'Perfil'}</Text>
        {descricao ? <Text style={[tipo.apoio, { color: tema.tintaFraca }]} numberOfLines={2}>{descricao}</Text> : null}
      </View>
      <Tocavel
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
      </Tocavel>
    </View>
  );
}

function PreviewTema({ opcao, selecionada, tema, onPress, bloqueada }) {
  const sistema = opcao.id === 'sistema';
  const amostra = opcao.id === 'escuro' ? temas.escuro : temas.claro;
  return (
    <Tocavel
      accessibilityRole="radio"
      haptico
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
              <Icone nome="check" cor={marca.forest} tamanho={medida.icone.pequeno} traco={medida.traco.stepper} />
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
    </Tocavel>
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

function LinhaAjuste({ tema, rotulo, icone, valor, ligado, aoPressionar, estado = {}, primeira }) {
  const interruptor = ligado !== undefined;
  const bloqueado = estado.ocupado || estado.indisponivel || !aoPressionar;
  const explicacao = estado.explicacao;
  const conteudo = estado.ocupado ? (
    <ActivityIndicator size="small" color={tema.tinta} />
  ) : interruptor ? (
    <Interruptor decorativo ligado={Boolean(ligado)} tema={tema} />
  ) : (
    <View style={styles.valorLinha}>
      {valor != null && <Text style={[tipo.corpo, numero, styles.valor, { color: tema.tintaFraca }]} numberOfLines={1}>{valor}</Text>}
      {aoPressionar && <Icone nome="chev" tamanho={medida.icone.pequeno} traco={medida.traco.cabecalho} cor={tema.tintaMuitoFraca} />}
    </View>
  );

  return (
    <View>
      {!primeira && <View style={[styles.divisor, { backgroundColor: tema.linha }]} />}
      <Tocavel
        escala={false}
        haptico={interruptor}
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
        style={styles.linha}
      >
        {icone && <Icone nome={icone} cor={tema.tinta} />}
        <Text style={[tipo.corpo, styles.flexivel, { color: tema.tinta }]}>{rotulo}</Text>
        {conteudo}
      </Tocavel>
      {explicacao && (interruptor || bloqueado) && (
        <Text style={[tipo.apoio, styles.explicacaoLinha, icone && styles.explicacaoComIcone, { color: tema.tintaSuave }]}>
          {explicacao}
        </Text>
      )}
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

        <Secao tema={tema} titulo="Aparência" indice={1}>
          <SeletorTema tema={tema} valor={preferencias.aparencia} aoAlterar={acoes.aparencia} estado={estados.aparencia} />
        </Secao>

        {acoes.thiago && (
          <Secao tema={tema} titulo="Thiago" indice={2}>
            {linha('thiago', 'Como o Thiago responde', 'sliders', { primeira: true, valor: preferencias.estiloThiago })}
          </Secao>
        )}

        <Secao tema={tema} titulo="Vendas" indice={3}>
          {linha('somVenda', 'Som ao registrar venda', 'som', { primeira: true, ligado: preferencias.somVenda ?? null })}
          {linha('pagamentoPadrao', 'Pagamento padrão', 'pix', { valor: pagamento?.rotulo })}
          {linha('metaDia', 'Meta do dia', 'target', { valor: saldoMeta == null ? null : formatarCentavos(saldoMeta) })}
          {linha('tempoDesfazer', 'Tempo para desfazer', 'undo', { valor: prazoDesfazer == null ? null : `${prazoDesfazer} s` })}
        </Secao>

        <Secao tema={tema} titulo="Negócio" indice={4}>
          {linha('dadosNegocio', 'Dados do negócio', 'store', { primeira: true, valor: conta?.nome })}
          {linha('equipe', 'Equipe e permissões', 'team', { valor: quantidadeEquipe })}
          {acoes.trocarNegocio && linha('trocarNegocio', 'Trocar negócio', 'store')}
          {acoes.avanca && linha('avanca', 'Plano Avança', 'chart')}
          {linha('resumoDiario', 'Resumo diário no fim do dia', 'order', { ligado: preferencias.resumoDiario ?? null })}
        </Secao>

        {acoes.desenvolvedor && <Secao tema={tema} titulo="Sobre o app">
          {acoes.sincronizacao && linha('sincronizacao', 'Sincronização', 'sync', { primeira: true })}
          {linha('desenvolvedor', 'Desenvolvedor', 'sliders', { primeira: !acoes.sincronizacao })}
        </Secao>}

        <Secao tema={tema} titulo="Segurança" indice={5}>
          {linha('biometria', 'Entrar com biometria', 'biometria', { primeira: true, ligado: preferencias.biometria ?? null })}
          {linha('dispositivos', 'Seus dispositivos', 'phone', { valor: quantidadeDispositivos })}
        </Secao>

        <Tocavel
          accessibilityRole="button"
          accessibilityState={{ disabled: !podeSair, busy: Boolean(estados.sair?.ocupado) }}
          disabled={!podeSair}
          onPress={acoes.sair}
          style={[styles.sair, { backgroundColor: tema.superficie }]}
        >
          {estados.sair?.ocupado ? <ActivityIndicator color={tema.textoErro} /> : (
            <Text style={[tipo.corpoForte, { color: tema.textoErro }]}>Sair deste dispositivo</Text>
          )}
        </Tocavel>
      </ScrollView>
      {onNavegar && <BarraNavegacao abaAtiva="ajustes" onNavegar={onNavegar} aplicarAreaSegura={aplicarAreaSegura} />}
    </View>
  );
}

export function Desenvolvedor({ tema, onVoltar, onNotificar, onSom }) {
  const operacao = useOperacao();
  const [mensagem, definirMensagem] = useState(null);
  const testar = (acao) => operacao.executar(async () => {
    definirMensagem(null);
    definirMensagem(await acao());
  });
  return (
    <TelaAcesso onVoltar={onVoltar}>
      <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>Desenvolvedor</Text>
      <Secao tema={tema} titulo="Testes do aparelho">
        <LinhaAjuste tema={tema} primeira rotulo="Simular notificação no Android" icone="bell"
          aoPressionar={() => testar(onNotificar)} estado={{ indisponivel: operacao.carregando }} />
        <LinhaAjuste tema={tema} rotulo="Reproduzir som de venda" icone="som"
          aoPressionar={() => testar(onSom)} estado={{ indisponivel: operacao.carregando }} />
      </Secao>
      <Retorno tema={tema} mensagem={mensagem} erro={operacao.erro} />
    </TelaAcesso>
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
  function fechar() {
    if (!ocupado) aoFechar?.();
  }

  return (
    <FolhaV4
      titulo={titulo}
      subtitulo={descricao}
      onFechar={fechar}
      bloqueada={ocupado}
      rodape={aoConfirmar && textoConfirmar ? <Botao carregando={ocupado} onPress={aoConfirmar}>{textoConfirmar}</Botao> : null}
    >
      {ocupado && !aoConfirmar && <ActivityIndicator accessibilityLabel="Carregando" color={tema.tinta} />}
      {erro ? <Retorno tema={tema} erro={erro} onTentar={aoAtualizar} /> : null}
      {campos.map(({ id, rotulo, valor, aoAlterar, somenteLeitura, ...entrada }) => (
        <Campo key={id} rotulo={rotulo} value={valor ?? ''} onChangeText={aoAlterar}
          editable={!ocupado && !somenteLeitura} {...entrada} />
      ))}
      {opcoes.length > 0 && (
        <View style={[styles.grupo, { backgroundColor: tema.superficie }]}>
          {opcoes.map(({ id, rotulo, descricao: nota, selecionado, aoPressionar, desabilitado }, indice) => (
            <View key={id}>
              {indice > 0 && <View style={[styles.divisorOpcao, { backgroundColor: tema.linha }]} />}
              <Tocavel accessibilityRole="radio" escala={false} haptico aria-checked={Boolean(selecionado)}
                accessibilityState={{ checked: Boolean(selecionado), disabled: ocupado || Boolean(desabilitado) }}
                disabled={ocupado || desabilitado} onPress={aoPressionar} style={styles.opcaoModal}>
                <View style={styles.flexivel}>
                  <Text style={[tipo.corpo, { color: tema.tinta }]}>{rotulo}</Text>
                  {nota && <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>{nota}</Text>}
                </View>
                {selecionado && <Icone nome="check" cor={tema.link} />}
              </Tocavel>
            </View>
          ))}
        </View>
      )}
      {interruptores.length > 0 && (
        <View style={[styles.grupo, { backgroundColor: tema.superficie }]}>
          {interruptores.map(({ id, descricao: explicacao, ...interruptor }, indice) => (
            <LinhaAjuste key={id} tema={tema} primeira={indice === 0}
              estado={{ indisponivel: ocupado, explicacao }} {...interruptor} />
          ))}
        </View>
      )}
      {itens.length > 0 && (
        <View style={[styles.grupo, { backgroundColor: tema.superficie }]}>
          {itens.map(({ id, rotulo, descricao: nota, icone, valor, acao, aoPressionar, desabilitado }, indice) => {
            const conteudo = (
              <>
                {icone && <Icone nome={icone} cor={tema.tinta} />}
                <View style={styles.flexivel}>
                  <Text style={[tipo.corpo, { color: tema.tinta }]}>{rotulo}</Text>
                  {nota && <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>{nota}</Text>}
                </View>
                {valor && <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>{valor}</Text>}
                {acao && <Text style={[tipo.apoioForte, { color: aoPressionar ? tema.link : tema.tintaFraca }]}>{acao}</Text>}
              </>
            );
            return (
              <View key={id}>
                {indice > 0 && <View style={[styles.divisorOpcao, { backgroundColor: tema.linha }]} />}
                {aoPressionar ? (
                  <Tocavel accessibilityRole="button" escala={false}
                    accessibilityState={{ disabled: ocupado || Boolean(desabilitado) }}
                    disabled={ocupado || desabilitado} onPress={aoPressionar} style={styles.opcaoModal}>{conteudo}</Tocavel>
                ) : <View style={styles.opcaoModal}>{conteudo}</View>}
              </View>
            );
          })}
        </View>
      )}
      {children}
    </FolhaV4>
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
  sair: {
    marginTop: espaco.x10,
    minHeight: medida.botao,
    paddingHorizontal: espaco.x4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raio.r28,
  },
  opcaoModal: {
    minHeight: medida.linha,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.x4,
    paddingHorizontal: espaco.x4,
    paddingVertical: espaco.x3,
  },
  divisorOpcao: { height: StyleSheet.hairlineWidth, marginLeft: espaco.x4 },
});
