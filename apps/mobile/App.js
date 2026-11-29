import { useState } from 'react';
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

// Vender/RevisarVenda (UC09) ainda usam o catálogo de demonstração
import produtosIniciais from './src/mocks/produtos';
import { FILTROS_PRODUTOS_INICIAIS } from './src/utils/filtrosProdutos';
import { paraProdutoDasTelas } from './src/utils/produtoExibicao';


export default function App() {
  const [telaAtual, setTelaAtual] = useState('gestao');
  const [produtos] = useState(produtosIniciais);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  // UC07: null = nova categoria; objeto = categoria em edição
  const [categoriaEmEdicao, setCategoriaEmEdicao] = useState(null);
  const [origemNovoProduto, setOrigemNovoProduto] = useState('gestao');
  const [proximoRegistro, setProximoRegistro] = useState(1);
  const [vendaRegistrada, setVendaRegistrada] = useState(null);
  
  // UC04 CA3: filtros da tela Produtos ficam aqui para sobreviver à ida ao detalhe e à volta.
  // Trocar de negócio remonta o App (key em app/negocio.js), então os filtros recomeçam (RT01).
  const [filtrosProdutos, setFiltrosProdutos] = useState(FILTROS_PRODUTOS_INICIAIS);

  const [carrinho, setCarrinho] = useState([]);
  const [dadosTroco, setDadosTroco] = useState({
    valorDevido: 8.0,
    valorEntregue: 10.0,
  });

  function abrirMetas() {
    setTelaAtual('entrada');
  }

  function abrirCombinacoes() {
    setTelaAtual('combinacoes');
  }

  function abrirTroco(dados = {}) {
    if (dados?.valorTotal !== undefined) {
      setDadosTroco((prev) => ({
        ...prev,
        valorDevido: dados.valorTotal,
      }));
    }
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
        (item) => item.produtoId === produto.id
      );

      if (itemExistente) {
        return atual.map((item) =>
          item.produtoId === produto.id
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
          produtoId: produto.id,
          quantidade: 1,
        },
      ];
    });
  }

  function removerProduto(produto) {
    setCarrinho((atual) =>
      atual.filter((item) => item.produtoId !== produto.id)
    );
  }

  function alterarQuantidade(produtoId, novaQuantidade) {
    setCarrinho((atual) =>
      atual.map((item) =>
        item.produtoId === produtoId
          ? { ...item, quantidade: novaQuantidade }
          : item
      )
    );
  }

  function removerItemCarrinho(produtoId) {
    setCarrinho((atual) =>
      atual.filter((item) => item.produtoId !== produtoId)
    );
  }

  function navegarPara(tela) {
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

  function confirmarVenda(dadosVenda) {
    setVendaRegistrada({
      ...dadosVenda,
      registro: proximoRegistro,
    });

    setProximoRegistro((atual) => atual + 1);

    setCarrinho([]);
    setTelaAtual('vendaRegistrada');
  }

  function iniciarNovaVenda() {
    setCarrinho([]);
    setTelaAtual('vender');
  }

  return (
    <>
      <StatusBar
        style={telaAtual === 'vendaRegistrada' ? 'light' : 'dark'}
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
          produtos={produtos}
          carrinho={carrinho}
          onAdicionarProduto={adicionarProduto}
          onRemoverProduto={removerProduto}
          onAlterarQuantidade={alterarQuantidade}
          onRevisarVenda={revisarVenda}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'revisarVenda' && (
        <RevisarVenda
          produtos={produtos}
          carrinho={carrinho}
          onVoltar={() => setTelaAtual('vender')}
          onConfirmarVenda={confirmarVenda}
          onAbrirTroco={abrirTroco}
        />
      )}

      {telaAtual === 'troco' && (
        <TrocoScreen
          valorDevido={dadosTroco.valorDevido}
          valorEntregueInicial={dadosTroco.valorEntregue}
          onVoltar={() => setTelaAtual('revisarVenda')}
          onUsarRecebimento={({ valorRecebido }) => {
            confirmarVenda({ valorTotal: valorRecebido });
          }}
        />
      )}

      {telaAtual === 'vendaRegistrada' && vendaRegistrada && (
        <VendaRegistradaScreen
          valorTotal={vendaRegistrada.valorTotal}
          registro={vendaRegistrada.registro}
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
