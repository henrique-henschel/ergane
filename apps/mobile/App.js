import { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { useAudioPlayer } from 'expo-audio';
import { StatusBar } from 'expo-status-bar';

import Produtos from './src/screens/gestao/Produtos';
import DetalhesProdutos from './src/screens/gestao/DetalhesProdutos';
import Vender from './src/screens/venda/Vender';
import RevisarVenda from './src/screens/venda/RevisarVenda';
import EntradaScreen from './src/screens/EntradaScreen';
import CombinacoesScreen from './src/screens/CombinacoesScreen';
import VendaRegistradaScreen from './src/screens/venda/VendaRegistrada';
import TrocoScreen from './src/screens/venda/TrocoScreen';
import NovoProdutoScreen from './src/screens/NovoProdutoScreen';
import Categorias from './src/screens/gestao/Categorias';
import CategoriaFormulario from './src/screens/gestao/CategoriaFormulario';

import { FILTROS_PRODUTOS_INICIAIS } from './src/utils/filtrosProdutos';
import { paraProdutoDasTelas } from './src/utils/produtoExibicao';
import { novaChaveOperacao } from './src/services/produtos';
import { calcularTotalVenda, atualizarItensDaVenda } from './src/services/catalogoVenda';
import { criarRegistroVenda, exigeRevisarCatalogo } from './src/services/vendas';
import { paraCentavos } from './src/utils/dinheiro';
import { usePreferenciasVendas, useTema } from './src/ajustes/ProvedorAparencia';

const somConfirmacaoVenda = require('./assets/venda-confirmada.wav');
const telasDeDestino = { produtos: 'gestao', inicio: 'gestao', vender: 'vender' };

export default function App({ requisitar, contaId, destino, navegacao }) {
  const [telaAtual, setTelaAtual] = useState('gestao');
  const tema = useTema();
  const preferencias = usePreferenciasVendas(contaId)?.valores;
  const audio = useAudioPlayer(preferencias?.somVenda ? somConfirmacaoVenda : null);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  // UC07: null = nova categoria; objeto = categoria em edição
  const [categoriaEmEdicao, setCategoriaEmEdicao] = useState(null);
  const [origemNovoProduto, setOrigemNovoProduto] = useState('gestao');
  const [vendaRegistrada, setVendaRegistrada] = useState(null);
  const [filtrosVenda, setFiltrosVenda] = useState(FILTROS_PRODUTOS_INICIAIS);
  const [registroVenda] = useState(() => criarRegistroVenda({ requisitar, novaChave: novaChaveOperacao }));
  const acaoVenda = useRef(false);
  const [processandoVenda, setProcessandoVenda] = useState(false);
  const [revisaoDesatualizada, setRevisaoDesatualizada] = useState(false);
  const [mensagemVenda, setMensagemVenda] = useState(null);
  
  // UC04 CA3: filtros da tela Produtos ficam aqui para sobreviver à ida ao detalhe e à volta.
  // Trocar de negócio remonta o App (key em app/negocio.js), então os filtros recomeçam (RT01).
  const [filtrosProdutos, setFiltrosProdutos] = useState(FILTROS_PRODUTOS_INICIAIS);

  const [carrinho, setCarrinho] = useState([]);
  const [pagamentoEscolhido, setFormaPagamento] = useState(undefined);
  const formaPagamento = pagamentoEscolhido === undefined
    ? preferencias?.pagamentoPadrao ?? null
    : pagamentoEscolhido;
  const [valorEntregue, setValorEntregue] = useState('');
  const totalCentavos = calcularTotalVenda(carrinho);

  useEffect(() => {
    if (typeof destino !== 'string' || !Object.hasOwn(telasDeDestino, destino)
      || registroVenda.temTentativaPendente()) return;
    setTelaAtual(telasDeDestino[destino]);
  }, [destino, navegacao, registroVenda]);

  function abrirCombinacoes() {
    setTelaAtual('combinacoes');
  }

  function abrirTroco() {
    if (acaoVenda.current || registroVenda.temTentativaPendente()) return;
    setTelaAtual('troco');
  }

  function atualizarFiltrosProdutos(novosFiltros) {
    setFiltrosProdutos((atuais) => ({
      ...atuais,
      ...novosFiltros,
    }));
  }

  // UC03: ponto de entrada do cadastro. Para ligar um botão (ex.: "Novo produto" em Produtos),
  // basta repassar `() => abrirNovoProduto('gestao')` à tela; "Voltar" retorna para a origem.
  function abrirNovoProduto(origem = telaAtual) {
    setOrigemNovoProduto(origem);
    setTelaAtual('novoProduto');
  }

  // Após salvar na API, exibe os detalhes do produto real devolvido por ela.
  function concluirCadastroProduto(produtoApi, nomeCategoria) {
    setProdutoSelecionado(paraProdutoDasTelas(produtoApi, nomeCategoria));
    setTelaAtual('detalheProduto');
  }

  // UC05: o detalhe repassa o produto com a versão mais recente que carregou
  function abrirEdicaoProduto(produto) {
    setProdutoSelecionado(produto);
    setTelaAtual('editarProduto');
  }

  function abrirDetalheProduto(produto) {
    setProdutoSelecionado(produto);
    setTelaAtual('detalheProduto');
  }

  function voltarInicio() {
    setTelaAtual('gestao');
  }

  function adicionarProduto(produto) {
    setCarrinho((atual) => {
      const itemExistente = atual.find(
        (item) => item.produto.id === produto.id
      );

      if (itemExistente) {
        return atual.map((item) =>
          item.produto.id === produto.id
            ? {
                ...item,
                quantidade: item.quantidade + 1,
              }
            : item
        );
      }

      return [
        ...atual,
        {
          produto,
          quantidade: 1,
        },
      ];
    });
  }

  function removerProduto(produto) {
    setCarrinho((atual) =>
      atual.filter((item) => item.produto.id !== produto.id)
    );
  }

  function alterarQuantidade(produtoId, novaQuantidade) {
    setCarrinho((atual) =>
      atual.map((item) =>
        item.produto.id === produtoId
          ? { ...item, quantidade: novaQuantidade }
          : item
      )
    );
  }

  function removerItemCarrinho(produtoId) {
    setCarrinho((atual) =>
      atual.filter((item) => item.produto.id !== produtoId)
    );
  }

  function navegarPara(tela) {
    if (acaoVenda.current || registroVenda.temTentativaPendente()) return;
    if (tela === 'ajustes') {
      router.push('/ajustes');
      return;
    }
    if (tela === 'gestao' || tela === 'produtos') {
      setTelaAtual('gestao');
    }

    if (tela === 'vender') {
      setTelaAtual('vender');
    }

    // Aba "Análises" da tela Produtos: acesso às análises disponíveis (ex.: produtos que combinam, UC30)
    if (tela === 'analises') {
      setTelaAtual('entrada');
    }
  }

  function revisarVenda() {
    setTelaAtual('revisarVenda');
  }

  function voltarAoCarrinho() {
    if (acaoVenda.current || registroVenda.temTentativaPendente()) return;
    setTelaAtual('vender');
  }

  async function recarregarRevisao() {
    try {
      const itens = await atualizarItensDaVenda(requisitar, carrinho);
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
    if (acaoVenda.current) return;
    acaoVenda.current = true;
    setProcessandoVenda(true);
    try {
      await acao();
    } finally {
      acaoVenda.current = false;
      setProcessandoVenda(false);
    }
  }

  function confirmarVenda() {
    if (revisaoDesatualizada || !carrinho.length
      || carrinho.some(({ produto }) => produto.indisponivel)) return;
    return executarAcaoVenda(async () => {
      setMensagemVenda(null);
      try {
        const itens = carrinho.map(({ produto, quantidade }) => ({
          produtoId: produto.id, quantidade, versaoProduto: produto.versao,
        }));
        const venda = await registroVenda.confirmar(itens, formaPagamento);
        if (!venda) return;
        setVendaRegistrada(venda);
        setCarrinho([]);
        setFormaPagamento(undefined);
        setValorEntregue('');
        setTelaAtual('vendaRegistrada');
        if (preferencias?.somVenda) {
          // Reproduzir o som é independente da confirmação que a API já devolveu.
          Promise.resolve().then(() => audio.seekTo(0)).then(() => audio.play()).catch(() => {});
        }
      } catch (erro) {
        if (exigeRevisarCatalogo(erro)) {
          setRevisaoDesatualizada(true);
          await recarregarRevisao();
          return;
        }
        const tentativaPendente = registroVenda.temTentativaPendente();
        setMensagemVenda({
          erro: true,
          texto: tentativaPendente
            ? 'A confirmação ainda está pendente. Tente novamente para verificar a mesma venda.'
            : erro.message,
        });
      }
    });
  }

  function iniciarNovaVenda() {
    setCarrinho([]);
    setFormaPagamento(undefined);
    setValorEntregue('');
    setMensagemVenda(null);
    setTelaAtual('vender');
  }

  return (
    <>
      <StatusBar
        style={telaAtual === 'vendaRegistrada' || tema.nome === 'escuro' ? 'light' : 'dark'}
      />

      {telaAtual === 'entrada' && (
        <EntradaScreen
          onAbrirCombinacoes={abrirCombinacoes}
          onVoltarInicio={voltarInicio}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'gestao' && (
        <Produtos
          filtros={filtrosProdutos}
          onAlterarFiltros={atualizarFiltrosProdutos}
          onSelecionarProduto={abrirDetalheProduto}
          onNovoProduto={() => abrirNovoProduto('gestao')}
          onAbrirCategorias={() => setTelaAtual('categorias')}
          onVoltarVazio={() => navegarPara('analises')}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'categorias' && (
        <Categorias
          onVoltar={() => setTelaAtual('gestao')}
          onNovaCategoria={() => {
            setCategoriaEmEdicao(null);
            setTelaAtual('categoriaFormulario');
          }}
          onSelecionarCategoria={(categoria) => {
            setCategoriaEmEdicao(categoria);
            setTelaAtual('categoriaFormulario');
          }}
          onAbrirSemCategoria={() => {
            atualizarFiltrosProdutos({ categoria: 'sem' });
            setTelaAtual('gestao');
          }}
        />
      )}

      {telaAtual === 'categoriaFormulario' && (
        <CategoriaFormulario
          key={categoriaEmEdicao?.id ?? 'nova'}
          categoria={categoriaEmEdicao}
          onVoltar={() => setTelaAtual('categorias')}
          onSalva={() => setTelaAtual('categorias')}
          onExcluida={() => setTelaAtual('categorias')}
        />
      )}

      {telaAtual === 'detalheProduto' && produtoSelecionado && (
        <DetalhesProdutos
          key={produtoSelecionado.id}
          produto={produtoSelecionado}
          onVoltar={() => setTelaAtual('gestao')}
          onEditar={abrirEdicaoProduto}
          onArquivado={() => setTelaAtual('gestao')}
        />
      )}

      {telaAtual === 'vender' && (
        <Vender
          requisitar={requisitar}
          filtros={filtrosVenda}
          onAlterarFiltros={(alteracoes) => setFiltrosVenda((atuais) => ({ ...atuais, ...alteracoes }))}
          carrinho={carrinho}
          totalCentavos={totalCentavos}
          onAdicionarProduto={adicionarProduto}
          onRemoverProduto={removerProduto}
          onAlterarQuantidade={alterarQuantidade}
          onRevisarVenda={revisarVenda}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'revisarVenda' && (
        <RevisarVenda
          carrinho={carrinho}
          totalCentavos={totalCentavos}
          formaPagamento={formaPagamento}
          onFormaPagamento={setFormaPagamento}
          valorEntregue={valorEntregue}
          onValorEntregue={setValorEntregue}
          mensagem={mensagemVenda}
          processando={processandoVenda}
          tentativaPendente={registroVenda.temTentativaPendente()}
          revisaoDesatualizada={revisaoDesatualizada}
          onAtualizarRevisao={() => executarAcaoVenda(recarregarRevisao)}
          onRemoverItem={removerItemCarrinho}
          onVoltar={voltarAoCarrinho}
          onConfirmarVenda={confirmarVenda}
          onAbrirTroco={abrirTroco}
        />
      )}

      {telaAtual === 'troco' && (
        <TrocoScreen
          valorDevidoCentavos={totalCentavos}
          valorEntregueInicial={valorEntregue}
          onVoltar={() => setTelaAtual('revisarVenda')}
          onUsarCalculo={(entregue) => {
            setValorEntregue(entregue);
            setTelaAtual('revisarVenda');
          }}
        />
      )}

      {telaAtual === 'vendaRegistrada' && vendaRegistrada && (
        <VendaRegistradaScreen
          totalCentavos={paraCentavos(vendaRegistrada.totalRegistrado)}
          registro={vendaRegistrada.id}
          onNovaVenda={iniciarNovaVenda}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'novoProduto' && (
        <NovoProdutoScreen
          onVoltar={() => setTelaAtual(origemNovoProduto)}
          onProdutoSalvo={concluirCadastroProduto}
        />
      )}

      {telaAtual === 'editarProduto' && produtoSelecionado && (
        <NovoProdutoScreen
          key={produtoSelecionado.id}
          produto={produtoSelecionado}
          onVoltar={() => setTelaAtual('detalheProduto')}
          onProdutoSalvo={concluirCadastroProduto}
        />
      )}

      {telaAtual === 'combinacoes' && (
        <CombinacoesScreen
          onVoltar={() => setTelaAtual('entrada')}
        />
      )}

    </>
  );
}
