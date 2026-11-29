import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';

import GestaoScreen from './src/screens/gestao/GestaoScreen';
import CatalogoScreen from './src/screens/gestao/estoque/CatalogoScreen';
import DetalhesScreen from './src/screens/gestao/estoque/DetalhesScreen';
import Vender from './src/screens/venda/Vender';
import RevisarVenda from './src/screens/venda/RevisarVenda';
import EntradaScreen from './src/screens/EntradaScreen';
import CombinacoesScreen from './src/screens/CombinacoesScreen';
import VendaRegistradaScreen from './src/screens/venda/VendaRegistrada';
import TrocoScreen from './src/screens/venda/TrocoScreen';
import NovoProdutoScreen from './src/screens/NovoProdutoScreen';

import produtosIniciais from './src/mocks/produtos';
import { paraProdutoDoCatalogo } from './src/services/produtos';


export default function App() {
  const [telaAtual, setTelaAtual] = useState('gestao');
  const [produtos, setProdutos] = useState(produtosIniciais);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [origemNovoProduto, setOrigemNovoProduto] = useState('gestao');
  const [proximoRegistro, setProximoRegistro] = useState(1);
  const [vendaRegistrada, setVendaRegistrada] = useState(null);
  
  const [filtros, setFiltros] = useState({
    nome: '',
    categoria: 'Todas',
    disponibilidade: 'Todas',
    pagina: 1,
  });

  const [carrinho, setCarrinho] = useState([]);
  const [dadosTroco, setDadosTroco] = useState({
    valorDevido: 8.0,
    valorEntregue: 10.0,
  });

  function abrirCatalogo() {
    setTelaAtual('catalogo');
  }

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

  function atualizarFiltros(novosFiltros) {
    setFiltros((atuais) => ({
      ...atuais,
      ...novosFiltros,
    }));
  }

  function consultarProduto(produto) {
    setProdutoSelecionado(produto);
    setTelaAtual('detalhes');
  }

  // UC03: ponto de entrada do cadastro. Para ligar um botão (ex.: "Novo produto" no Catálogo),
  // basta repassar `() => abrirNovoProduto('catalogo')` à tela; "Voltar" retorna para a origem.
  function abrirNovoProduto(origem = telaAtual) {
    setOrigemNovoProduto(origem);
    setTelaAtual('novoProduto');
  }

  // Após salvar na API, exibe o produto criado. O catálogo ainda é mockado (UC04),
  // então o produto também entra na lista local até a listagem vir da API.
  function concluirCadastroProduto(produtoApi, nomeCategoria) {
    const produto = paraProdutoDoCatalogo(produtoApi, nomeCategoria);
    setProdutos((atuais) => [produto, ...atuais.filter((item) => item.id !== produto.id)]);
    setProdutoSelecionado(produto);
    setTelaAtual('detalhes');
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
    if (tela === 'gestao') {
      setTelaAtual('gestao');
    }

    if (tela === 'vender') {
      setTelaAtual('vender');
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
          onAbrirNovoProduto={() => abrirNovoProduto('entrada')}
          onVoltarInicio={voltarInicio}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'gestao' && (
        <GestaoScreen
          onAbrirCatalogo={abrirCatalogo}
          onAbrirMetas={abrirMetas}
          onAbrirTroco={abrirTroco}
          onVoltarInicio={voltarInicio}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'catalogo' && (
        <CatalogoScreen
          produtos={produtos}
          filtros={filtros}
          onAtualizarFiltros={atualizarFiltros}
          onSelecionarProduto={consultarProduto}
          onVoltar={() => setTelaAtual('gestao')}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'detalhes' && produtoSelecionado && (
        <DetalhesScreen
          produto={produtoSelecionado}
          onVoltar={() => setTelaAtual('catalogo')}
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

      {telaAtual === 'combinacoes' && (
        <CombinacoesScreen
          onVoltar={() => setTelaAtual('entrada')}
        />
      )}

    </>
  );
}
