import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { addNetworkStateListener, useNetworkState } from 'expo-network';
import { useAudioPlayer } from 'expo-audio';
import { useSessao } from '../auth/ProvedorSessao';
import { usePreferenciasVendas } from '../ajustes/ProvedorAparencia';
import { FILTROS_PRODUTOS_INICIAIS } from '../utils/filtrosProdutos';
import { calcularTotalVenda, atualizarItensDaVenda } from '../services/catalogoVenda';
import { criarRegistroVenda, exigeRevisarCatalogo } from '../services/vendas';
import { paraCentavos } from '../utils/dinheiro';
import { novaChaveOperacao } from '../services/produtos';
import { concluirOperacao, listarOperacoes, salvarVendaOffline, atualizarOperacao, guardarCatalogo } from '../offline/banco';
import { podeEnfileirarVenda } from '../offline/logica';

const ContextoNegocio = createContext(null);
const somConfirmacaoVenda = require('../../assets/venda-confirmada.wav');

/**
 * Estado que vive enquanto um negócio está selecionado: filtros, carrinho da venda e o último
 * produto aberto. Montado com key={contaId} no layout de (negocio): trocar de negócio recomeça
 * tudo do zero (RT01).
 */
export function ProvedorNegocio({ children }) {
  const { requisitar, conta, offline: sessaoOffline, atualizar: atualizarSessao } = useSessao();
  const rede = useNetworkState();
  const contaId = conta?.contaId;
  const requisitarNoNegocio = useCallback(
    (caminho, opcoes) => requisitar(caminho, { ...opcoes, contaEsperada: contaId }),
    [requisitar, contaId]
  );
  const preferencias = usePreferenciasVendas(contaId)?.valores;
  const audio = useAudioPlayer(preferencias?.somVenda ? somConfirmacaoVenda : null);

  // UC04 CA3: filtros de Produtos sobrevivem à ida ao detalhe e à volta.
  const [filtrosProdutos, setFiltrosProdutos] = useState(FILTROS_PRODUTOS_INICIAIS);
  const [filtrosVenda, setFiltrosVenda] = useState(FILTROS_PRODUTOS_INICIAIS);
  // Último produto aberto (lista → detalhe → edição), com a versão mais recente que a tela carregou.
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);

  const [registroVenda] = useState(() => criarRegistroVenda({ requisitar: requisitarNoNegocio, novaChave: novaChaveOperacao }));
  const acaoVenda = useRef(false);
  const [processandoVenda, setProcessandoVenda] = useState(false);
  const [revisaoDesatualizada, setRevisaoDesatualizada] = useState(false);
  const [mensagemVenda, setMensagemVenda] = useState(null);
  const [vendaRegistrada, setVendaRegistrada] = useState(null);
  const [carrinho, setCarrinho] = useState([]);
  const [pagamentoEscolhido, setFormaPagamento] = useState(undefined);
  const formaPagamento = pagamentoEscolhido === undefined
    ? preferencias?.pagamentoPadrao ?? null
    : pagamentoEscolhido;
  const [valorEntregue, setValorEntregue] = useState('');
  const totalCentavos = calcularTotalVenda(carrinho);
  const sincronizando = useRef(false);

  const sincronizarPendentes = useCallback(async () => {
    if (!contaId || sessaoOffline || rede.isConnected !== true || rede.isInternetReachable === false
      || sincronizando.current) return;
    sincronizando.current = true;
    try {
      const pendentes = await listarOperacoes(contaId, ['PENDENTE', 'SINCRONIZANDO', 'ERRO']);
      for (const operacao of pendentes) {
        await atualizarOperacao(operacao.id, 'SINCRONIZANDO').catch(() => {});
        try {
          let respostaServidor;
          if (operacao.tipo === 'VENDA') {
            respostaServidor = await requisitarNoNegocio('/api/vendas', {
              metodo: 'POST', corpo: operacao.payload.corpo, cabecalhos: operacao.payload.cabecalhos,
            });
          } else {
            respostaServidor = await requisitarNoNegocio(`/api/produtos/${encodeURIComponent(operacao.payload.produtoId)}/movimentos`, {
              metodo: 'POST', corpo: { delta: operacao.payload.delta },
              cabecalhos: { 'Idempotency-Key': operacao.id },
            });
          }
          const produtoIds = operacao.tipo === 'VENDA'
            ? operacao.payload.corpo.itens.map(({ produtoId }) => produtoId) : [operacao.payload.produtoId];
          await Promise.all(produtoIds.map(async (produtoId) => {
            const produto = await requisitarNoNegocio(`/api/produtos/${encodeURIComponent(produtoId)}`);
            await guardarCatalogo(contaId, [produto]).catch(() => {});
          }));
          await concluirOperacao(operacao.id, respostaServidor?.id ?? null);
        } catch (erro) {
          await atualizarOperacao(operacao.id, erro.status === 401 || erro.status === 403 || erro.status === 404
            || erro.status === 409 || erro.status === 400
            ? 'CONFLITO' : 'ERRO', erro.message).catch(() => {});
          if (erro.status === 401 || erro.status === 403) break;
        }
      }
    } finally {
      sincronizando.current = false;
    }
  }, [contaId, sessaoOffline, rede.isConnected, rede.isInternetReachable, requisitarNoNegocio]);

  useEffect(() => {
    const retomar = () => {
      if (rede.isConnected === true && rede.isInternetReachable !== false) {
        Promise.resolve(atualizarSessao()).finally(() => sincronizarPendentes());
      } else sincronizarPendentes();
    };
    retomar();
    const redeSubscription = addNetworkStateListener(retomar);
    const appSubscription = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') retomar();
    });
    return () => { redeSubscription?.remove(); appSubscription.remove(); };
  }, [sincronizarPendentes, atualizarSessao, rede.isConnected, rede.isInternetReachable]);

  function atualizarFiltrosProdutos(novosFiltros) {
    setFiltrosProdutos((atuais) => ({ ...atuais, ...novosFiltros }));
  }

  function atualizarFiltrosVenda(alteracoes) {
    setFiltrosVenda((atuais) => ({ ...atuais, ...alteracoes }));
  }

  /** Enquanto uma confirmação está em andamento ou pendente, a venda não pode ser deixada. */
  function vendaTravada() {
    return acaoVenda.current || registroVenda.temTentativaPendente();
  }

  function adicionarProduto(produto) {
    setCarrinho((atual) => {
      const itemExistente = atual.find((item) => item.produto.id === produto.id);
      if (itemExistente) {
        return atual.map((item) =>
          item.produto.id === produto.id ? { ...item, quantidade: item.quantidade + 1 } : item
        );
      }
      return [...atual, { produto, quantidade: 1 }];
    });
  }

  function removerProduto(produto) {
    setCarrinho((atual) => atual.filter((item) => item.produto.id !== produto.id));
  }

  function alterarQuantidade(produtoId, novaQuantidade) {
    setCarrinho((atual) =>
      atual.map((item) => (item.produto.id === produtoId ? { ...item, quantidade: novaQuantidade } : item))
    );
  }

  function removerItemCarrinho(produtoId) {
    setCarrinho((atual) => atual.filter((item) => item.produto.id !== produtoId));
  }

  async function recarregarRevisao() {
    try {
      const itens = await atualizarItensDaVenda(requisitarNoNegocio, carrinho);
      setCarrinho(itens);
      setRevisaoDesatualizada(false);
      setMensagemVenda({
        erro: false,
        texto: itens.some(({ produto }) => produto.indisponivel)
          ? 'Remova os produtos indisponíveis e confira a venda antes de confirmar.'
          : 'O catálogo foi atualizado. Confira os produtos e o total antes de confirmar novamente.',
      });
    } catch {
      setMensagemVenda({ erro: true, texto: 'Não foi possível atualizar a revisão. Tente carregar os produtos novamente.' });
    }
  }

  async function executarAcaoVenda(acao) {
    if (acaoVenda.current) return undefined;
    acaoVenda.current = true;
    setProcessandoVenda(true);
    try {
      return await acao();
    } finally {
      acaoVenda.current = false;
      setProcessandoVenda(false);
    }
  }

  /** Devolve a venda registrada (a rota decide para onde ir) ou null se não registrou. */
  async function confirmarVenda(localizacao) {
    if (revisaoDesatualizada || !carrinho.length
      || carrinho.some(({ produto }) => produto.indisponivel)) return null;
    const venda = await executarAcaoVenda(async () => {
      setMensagemVenda(null);
      try {
        const itens = carrinho.map(({ produto, quantidade }) => ({
          produtoId: produto.id, quantidade, versaoProduto: produto.versao,
        }));
        const registrada = await registroVenda.confirmar(itens, formaPagamento, localizacao);
        if (!registrada) return null;
        const entregueCentavos = Number(valorEntregue.replace(/\D/g, ''));
        const totalRegistradoCentavos = paraCentavos(registrada.totalRegistrado);
        const trocoCentavos = formaPagamento === 'DINHEIRO' && valorEntregue
          && Number.isSafeInteger(entregueCentavos) && entregueCentavos >= totalRegistradoCentavos
          ? entregueCentavos - totalRegistradoCentavos
          : null;
        setVendaRegistrada({
          ...registrada,
          confirmadaEm: new Date(),
          trocoCentavos,
          entregueCentavos: trocoCentavos === null ? null : entregueCentavos,
        });
        setCarrinho([]);
        setFormaPagamento(undefined);
        setValorEntregue('');
        if (preferencias?.somVenda) {
          Promise.resolve().then(() => audio.seekTo(0)).then(() => audio.play()).catch(() => {});
        }
        return registrada;
      } catch (erro) {
        if (podeEnfileirarVenda(erro)) {
          const tentativa = registroVenda.obterTentativa();
          if (tentativa) {
            try {
              const totalLocal = carrinho.reduce((total, item) =>
                total + item.produto.precoCentavos * item.quantidade, 0);
              const agora = new Date();
              const payloadLocal = {
                ...tentativa,
                dadosLocais: {
                  totalRegistrado: (totalLocal / 100).toFixed(2),
                  itens: carrinho.map(({ produto, quantidade }, indice) => ({
                    id: `${tentativa.cabecalhos['Idempotency-Key']}-${indice}`,
                    produtoId: produto.id, nome: produto.nome, quantidade,
                    precoUnitario: (produto.precoCentavos / 100).toFixed(2),
                    subtotal: (produto.precoCentavos * quantidade / 100).toFixed(2),
                  })),
                  ocorrencia: tentativa.corpo.ocorrencia,
                  formaPagamentoInformada: tentativa.corpo.formaPagamentoInformada ?? null,
                  localizadaEm: agora.toISOString(),
                },
              };
              await salvarVendaOffline({ id: tentativa.cabecalhos['Idempotency-Key'], contaId, payload: payloadLocal });
              registroVenda.limparTentativa();
              const local = {
                id: tentativa.cabecalhos['Idempotency-Key'], situacao: 'PENDENTE', versao: 0,
                totalRegistrado: payloadLocal.dadosLocais.totalRegistrado,
                itens: payloadLocal.dadosLocais.itens,
                confirmadaEm: agora, estadoSincronizacao: 'PENDENTE',
              };
              setVendaRegistrada(local);
              setCarrinho([]); setFormaPagamento(undefined); setValorEntregue('');
              sincronizarPendentes();
              return local;
            } catch (erroLocal) {
              setMensagemVenda({ erro: true, texto: `A venda não foi salva neste aparelho. ${erroLocal.message}` });
              return null;
            }
          }
        }
        if (exigeRevisarCatalogo(erro)) {
          setRevisaoDesatualizada(true);
          await recarregarRevisao();
          return null;
        }
        setMensagemVenda({
          erro: true,
          texto: registroVenda.temTentativaPendente()
            ? 'A confirmação ainda está pendente. Tente novamente para verificar a mesma venda.'
            : erro.message,
        });
        return null;
      }
    });
    return venda ?? null;
  }

  function iniciarNovaVenda() {
    setVendaRegistrada(null);
    setCarrinho([]);
    setFormaPagamento(undefined);
    setValorEntregue('');
    setMensagemVenda(null);
  }

  return (
    <ContextoNegocio.Provider value={{
      requisitar: requisitarNoNegocio,
      contaId,
      offline: sessaoOffline,
      redeDisponivel: rede.isConnected === true && rede.isInternetReachable !== false,
      sincronizarPendentes,
      filtrosProdutos, atualizarFiltrosProdutos,
      filtrosVenda, atualizarFiltrosVenda,
      produtoSelecionado, setProdutoSelecionado,
      carrinho, totalCentavos, adicionarProduto, removerProduto, alterarQuantidade, removerItemCarrinho,
      formaPagamento, setFormaPagamento, valorEntregue, setValorEntregue,
      mensagemVenda, processandoVenda, revisaoDesatualizada,
      tentativaPendente: registroVenda.temTentativaPendente(),
      vendaTravada,
      atualizarRevisao: () => executarAcaoVenda(recarregarRevisao),
      confirmarVenda, iniciarNovaVenda, vendaRegistrada,
    }}>
      {children}
    </ContextoNegocio.Provider>
  );
}

export function useNegocio() {
  const negocio = useContext(ContextoNegocio);
  if (!negocio) throw new Error('useNegocio precisa estar dentro de ProvedorNegocio.');
  return negocio;
}
