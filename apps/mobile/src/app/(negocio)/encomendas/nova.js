import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, medida, numero, raio, tipo } from '../../../../theme';
import { useTema } from '../../../ajustes/ProvedorAparencia';
import { useProtegerFormulario } from '../../../hooks/useProtegerFormulario';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import { Botao, Campo, Icone, Nota } from '../../../screens/acesso/componentes';
import { CabecalhoPedido, Chip, dataLocal, dinheiroPedido, styles as comum } from '../../../screens/encomendas/componentes';
import { cadastrarEncomenda } from '../../../services/encomendas';
import { listarProdutos, novaChaveOperacao } from '../../../services/produtos';
import { formatarDataApi, formatarEntradaData, paraDataApi } from '../../../utils/data';
import { formatarCentavos, formatarEntradaDinheiro, paraCentavos, paraDecimalApi } from '../../../utils/dinheiro';

function BotaoQuantidade({ icone, texto, onPress, tema }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={texto} onPress={onPress} style={styles.mudarQuantidade}>
      <Icone nome={icone} cor={tema.tinta} tamanho={tipo.selo.lineHeight} />
    </Pressable>
  );
}

function SelecaoCatalogo({ itens, setItens, tema }) {
  const { requisitar } = useNegocio();
  const [selecionando, setSelecionando] = useState(false);
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(0);
  const [catalogo, setCatalogo] = useState({ registros: [], totalPaginas: 0 });
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!selecionando) return undefined;
    let ativo = true;
    const atraso = setTimeout(() => {
      setCarregando(true);
      setErro('');
      listarProdutos(requisitar, { nome: busca }, pagina)
        .then((resposta) => {
          if (!ativo) return;
          setCatalogo((anterior) => ({
            registros: pagina === 0 ? resposta.registros : [
              ...anterior.registros, ...resposta.registros.filter(({ id }) => !anterior.registros.some((p) => p.id === id)),
            ],
            totalPaginas: resposta.totalPaginas,
          }));
        })
        .catch((falha) => { if (ativo) setErro(falha.message || 'Não foi possível carregar os produtos.'); })
        .finally(() => { if (ativo) setCarregando(false); });
    }, 200);
    return () => { ativo = false; clearTimeout(atraso); };
  }, [requisitar, selecionando, busca, pagina, tentativa]);

  function mudarQuantidade(id, variacao) {
    setItens((atuais) => atuais.map((item) => item.produtoId === id
      ? { ...item, quantidade: Math.min(999, item.quantidade + variacao) } : item)
      .filter(({ quantidade }) => quantidade > 0));
  }

  function adicionar(produto) {
    const preco = paraCentavos(produto.precoVenda);
    if (preco === null) return;
    const descricaoSnapshot = [produto.nome, produto.diferenciador].filter(Boolean).join(' · ').slice(0, 200);
    const novo = { produtoId: produto.id, descricaoSnapshot, quantidade: 1, precoUnitario: preco / 100, precoCentavos: preco };
    setItens((atuais) => atuais.some(({ produtoId }) => produtoId === produto.id)
      ? atuais.map((item) => item.produtoId === produto.id ? { ...item, quantidade: Math.min(999, item.quantidade + 1) } : item)
      : [...atuais, novo]);
    setSelecionando(false);
  }

  return (
    <View style={[styles.grupo, { backgroundColor: tema.superficie }]}>
      {itens.map((item) => (
        <View key={item.produtoId} style={[comum.linha, styles.item, { borderBottomColor: tema.linha }]}>
          <Icone nome="box" cor={tema.info[1]} />
          <Text numberOfLines={2} style={[tipo.corpo, comum.flexivel, { color: tema.tinta }]}>{item.descricaoSnapshot}</Text>
          <View style={[comum.linha, styles.contagem, { backgroundColor: tema.fundo }]}>
            <BotaoQuantidade tema={tema} icone="minus" texto={`Remover uma unidade de ${item.descricaoSnapshot}`}
              onPress={() => mudarQuantidade(item.produtoId, -1)} />
            <Text style={[tipo.corpoForte, numero, { color: tema.tinta }]}>{item.quantidade}</Text>
            <BotaoQuantidade tema={tema} icone="plus" texto={`Adicionar uma unidade de ${item.descricaoSnapshot}`}
              onPress={() => mudarQuantidade(item.produtoId, 1)} />
          </View>
        </View>
      ))}
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: selecionando }}
        onPress={() => setSelecionando(!selecionando)} style={[comum.linha, styles.item, styles.semDivisor]}>
        <View style={[styles.mais, { backgroundColor: tema.destaque }]}>
          <Icone nome={selecionando ? 'close' : 'plus'} cor={tema.destaqueTexto} />
        </View>
        <Text style={[tipo.corpoForte, { color: tema.link }]}>{selecionando ? 'Fechar catálogo' : 'Adicionar item'}</Text>
      </Pressable>
      {selecionando && (
        <View style={styles.catalogo}>
          <Campo rotulo="Buscar produtos" value={busca} onChangeText={(termo) => {
            setBusca(termo);
            setPagina(0);
            setCatalogo({ registros: [], totalPaginas: 0 });
          }} />
          {catalogo.registros.map((produto) => (
            <Pressable key={produto.id} accessibilityRole="button" onPress={() => adicionar(produto)}
              style={[comum.linha, styles.opcaoProduto, { borderColor: tema.linha }]}>
              <View style={comum.flexivel}>
                <Text numberOfLines={2} style={[tipo.corpo, { color: tema.tinta }]}>{produto.nome}</Text>
                {produto.diferenciador ? <Text numberOfLines={1} style={[tipo.apoio, { color: tema.tintaFraca }]}>{produto.diferenciador}</Text> : null}
              </View>
              <Text style={[tipo.apoioForte, comum.valor, { color: tema.tinta }]}>{dinheiroPedido(produto.precoVenda)}</Text>
            </Pressable>
          ))}
          {carregando ? <ActivityIndicator color={tema.tinta} accessibilityLabel="Carregando produtos" />
            : erro ? <Botao variante="secundario" onPress={() => setTentativa((valor) => valor + 1)}>Tentar novamente</Botao>
              : catalogo.registros.length === 0 ? <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Nenhum produto encontrado.</Text>
                : pagina + 1 < catalogo.totalPaginas && <Botao variante="secundario" onPress={() => setPagina(pagina + 1)}>Carregar mais produtos</Botao>}
          {erro ? <Nota tipoNota="erro">{erro}</Nota> : null}
        </View>
      )}
    </View>
  );
}

const datas = [
  { id: 'hoje', rotulo: 'Hoje' },
  { id: 'amanha', rotulo: 'Amanhã' },
  { id: 'outra', rotulo: 'Outra data' },
];

export default function RotaNovaEncomenda() {
  const tema = useTema();
  const { bottom } = useSafeAreaInsets();
  const { requisitar } = useNegocio();
  const [referencia, setReferencia] = useState('');
  const [contato, setContato] = useState('');
  const [modo, setModo] = useState('catalogo');
  const [descricao, setDescricao] = useState('');
  const [itens, setItens] = useState([]);
  const [totalInformado, setTotalInformado] = useState(null);
  const [opcaoData, setOpcaoData] = useState('hoje');
  const [dataDigitada, setDataDigitada] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const operacao = useRef(null);
  const bloqueado = useRef(false);
  const alterado = Boolean(referencia || contato || descricao || itens.length || totalInformado || opcaoData !== 'hoje');
  const liberarSaida = useProtegerFormulario({ alterado, ocupado: salvando });
  const soma = itens.reduce((total, item) => total + item.precoCentavos * item.quantidade, 0);
  const total = totalInformado ?? (modo === 'catalogo' && itens.length ? formatarCentavos(soma).replace(/^R\$\s*/, '') : '');

  async function salvar() {
    if (bloqueado.current) return;
    const entregaPrevista = opcaoData === 'hoje' ? dataLocal() : opcaoData === 'amanha' ? dataLocal(1) : paraDataApi(dataDigitada);
    const totalCombinado = paraDecimalApi(total);
    const descrevendo = modo === 'descricao';
    const erros = {
      referencia: !referencia.trim() ? 'Informe o cliente ou uma referência para o pedido.' : null,
      detalhes: descrevendo ? (!descricao.trim() && 'Descreva o que foi pedido.') : (!itens.length && 'Adicione pelo menos um item.'),
      total: totalCombinado === null || totalCombinado >= 10 ** 10 ? 'Informe um total válido.' : null,
      data: !entregaPrevista ? 'Informe uma data de entrega válida.' : null,
    };
    setErro(erros);
    if (Object.values(erros).some(Boolean)) return;
    const dados = {
      referenciaPedido: referencia.trim(), contatoOpcional: contato.trim() || null,
      descricao: descrevendo ? descricao.trim() : null, totalCombinado, entregaPrevista,
      itens: descrevendo ? [] : itens.map(({ produtoId, descricaoSnapshot, quantidade, precoUnitario }) => ({
        produtoId, descricaoSnapshot, quantidade, precoUnitario,
      })),
    };
    const assinatura = JSON.stringify(dados);
    if (operacao.current?.assinatura !== assinatura) operacao.current = { assinatura, id: novaChaveOperacao() };
    bloqueado.current = true;
    setSalvando(true);
    try {
      const pedido = await cadastrarEncomenda(requisitar, { ...dados, operacaoId: operacao.current.id });
      if (!pedido?.id) throw new Error('O cadastro pode ter sido concluído. Confira a lista antes de reenviar.');
      liberarSaida();
      router.replace({ pathname: '/encomendas/[id]', params: { id: pedido.id } });
    } catch (falha) {
      setErro({ envio: falha.status ? falha.message : 'Não foi possível confirmar o cadastro. Confira a lista antes de reenviar.' });
    } finally {
      bloqueado.current = false;
      setSalvando(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[comum.tela, { backgroundColor: tema.fundo }]}>
      <ScrollView keyboardShouldPersistTaps="handled"
        contentContainerStyle={[comum.conteudo, styles.formulario, { paddingBottom: Math.max(bottom, espaco.x6) }]}>
        <CabecalhoPedido titulo="Nova encomenda" retorno="/encomendas" tema={tema} bloqueado={salvando} />
        <Campo rotulo="Cliente" value={referencia} onChangeText={setReferencia} maxLength={100} erro={erro?.referencia} />
        <Campo rotulo="Contato" value={contato} onChangeText={setContato} maxLength={100} placeholder="Opcional" />
        <View style={styles.campo}>
          <Text style={[tipo.apoioForte, { color: tema.tinta }]}>O que foi pedido</Text>
          <View style={[comum.linha, styles.chips]}>
            <Chip tema={tema} selecionado={modo === 'catalogo'} onPress={() => setModo('catalogo')}>Itens do catálogo</Chip>
            <Chip tema={tema} selecionado={modo === 'descricao'} onPress={() => setModo('descricao')}>Descrever à mão</Chip>
          </View>
          {modo === 'catalogo' ? <SelecaoCatalogo itens={itens} setItens={setItens} tema={tema} />
            : <Campo rotulo="Descrição" value={descricao} onChangeText={setDescricao} maxLength={500} placeholder="Descreva o pedido" />}
          {erro?.detalhes ? <Nota tipoNota="erro">{erro.detalhes}</Nota> : null}
        </View>
        <Campo rotulo="Total combinado (R$)" value={total} onChangeText={(texto) => setTotalInformado(formatarEntradaDinheiro(texto))}
          keyboardType="decimal-pad" placeholder="0,00" maxLength={16} erro={erro?.total}
          ajuda={modo === 'catalogo' && itens.length > 0 ? `Soma dos itens: ${formatarCentavos(soma)}. Você pode ajustar o total combinado.` : undefined} />
        <View style={styles.campo}>
          <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Entrega prevista</Text>
          <View style={[comum.linha, styles.chips]}>
            {datas.map(({ id, rotulo }) => <Chip key={id} tema={tema} selecionado={id === opcaoData} onPress={() => {
              setOpcaoData(id);
              if (id === 'outra' && !dataDigitada) setDataDigitada(formatarDataApi(dataLocal()));
            }}>{rotulo}</Chip>)}
          </View>
          {opcaoData === 'outra' && <Campo rotulo="Data de entrega" keyboardType="number-pad"
            value={dataDigitada} onChangeText={(texto) => setDataDigitada(formatarEntradaData(texto))}
            placeholder="DD/MM/AAAA" maxLength={10} erro={erro?.data} />}
        </View>
        {erro?.envio ? <Nota tipoNota="erro">{erro.envio}</Nota> : null}
        <View style={styles.rodape}>
          <Botao onPress={salvar} carregando={salvando}>Salvar encomenda</Botao>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: espaco.x6, flexGrow: 1 },
  campo: { gap: espaco.x2 },
  chips: { flexWrap: 'wrap' },
  grupo: { borderRadius: raio.r28, overflow: 'hidden', marginTop: espaco.x2 },
  item: { minHeight: medida.linha, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: espaco.x4, gap: espaco.x3 },
  semDivisor: { borderBottomWidth: 0 },
  contagem: { gap: 0, borderRadius: raio.pilula },
  mudarQuantidade: { width: medida.alvoMinimo, height: medida.alvoMinimo, justifyContent: 'center', alignItems: 'center' },
  mais: { width: medida.lead, height: medida.lead, borderRadius: raio.r20, alignItems: 'center', justifyContent: 'center' },
  catalogo: { padding: espaco.x4, gap: espaco.x2 },
  opcaoProduto: { minHeight: medida.alvoMinimo, borderBottomWidth: StyleSheet.hairlineWidth },
  rodape: { marginTop: 'auto', paddingTop: espaco.x4 },
});
