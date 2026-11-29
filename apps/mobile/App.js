import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useSessao } from './src/auth/ProvedorSessao';

import Produtos from './src/screens/gestao/Produtos';
import DetalhesProdutos from './src/screens/gestao/DetalhesProdutos';
import CatalogoScreen from './src/screens/gestao/estoque/CatalogoScreen';
import DetalhesScreen from './src/screens/gestao/estoque/DetalhesScreen';
import Vender from './src/screens/venda/Vender';
import RevisarVenda from './src/screens/venda/RevisarVenda';
import EntradaScreen from './src/screens/EntradaScreen';
import CombinacoesScreen from './src/screens/CombinacoesScreen';
import VendaRegistradaScreen from './src/screens/venda/VendaRegistrada';
import TrocoScreen from './src/screens/venda/TrocoScreen';
import HistoricoVenda from './src/screens/venda/HistoricoVenda';
import DetalheVenda from './src/screens/venda/DetalheVenda';
import InformarRecebimento from './src/screens/venda/InformarRecebimento';

import produtosIniciais from './src/mocks/produtos';


export default function App() {
  const sessao = useSessao();
  const [telaAtual, setTelaAtual] = useState('gestao');
  const [produtos, setProdutos] = useState(produtosIniciais);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [proximoRegistro, setProximoRegistro] = useState(1);
  const [vendaRegistrada, setVendaRegistrada] = useState(null);
  const [vendaSelecionada, setVendaSelecionada] = useState(null);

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

  function abrirDetalheProduto(produto) {
    setProdutoSelecionado(produto);
    setTelaAtual('detalheProduto');
  }

  function atualizarEstoqueProduto(produtoId, novaQuantidade) {
    setProdutos((atual) =>
      atual.map((item) =>
        item.id === produtoId
          ? { ...item, controlaEstoque: true, quantidade: novaQuantidade }
          : item
      )
    );
    setProdutoSelecionado((atual) =>
      atual && atual.id === produtoId
        ? { ...atual, controlaEstoque: true, quantidade: novaQuantidade }
        : atual
    );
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

    if (tela === 'historicoVendas' || tela === 'pedidos') {
      setTelaAtual('historicoVendas');
    }
  }

  function abrirDetalheVenda(venda) {
    setVendaSelecionada(venda);
    setTelaAtual('detalheVenda');
  }

  async function confirmarRecebimento(dados) {
    await sessao.registrarRecebimento(dados);
    setVendaSelecionada(null);
    setTelaAtual('historicoVendas');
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

      {telaAtual === 'historicoVendas' && (
        <HistoricoVenda
          consultarVendas={sessao.consultarVendas}
          consultarDetalhe={sessao.detalharVenda}
          onVoltar={() => setTelaAtual('gestao')}
          onAbrirVenda={abrirDetalheVenda}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'detalheVenda' && vendaSelecionada && (
        <DetalheVenda
          venda={vendaSelecionada}
          onVoltar={() => setTelaAtual('historicoVendas')}
          onInformarRecebimento={() => setTelaAtual('informarRecebimento')}
        />
      )}

      {telaAtual === 'informarRecebimento' && vendaSelecionada && (
        <InformarRecebimento
          venda={vendaSelecionada}
          onVoltar={() => setTelaAtual('detalheVenda')}
          onConfirmarRecebimento={confirmarRecebimento}
        />
      )}

      {telaAtual === 'entrada' && (
        <EntradaScreen
          onAbrirCombinacoes={abrirCombinacoes}
          onVoltarInicio={voltarInicio}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'gestao' && (
        <Produtos
          produtos={produtos}
          onAbrirCatalogo={abrirCatalogo}
          onSelecionarProduto={abrirDetalheProduto}
          onNavegar={navegarPara}
        />
      )}

      {telaAtual === 'detalheProduto' && produtoSelecionado && (
        <DetalhesProdutos
          produto={produtoSelecionado}
          onVoltar={() => setTelaAtual('gestao')}
          onAjustarEstoque={atualizarEstoqueProduto}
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

      {telaAtual === 'combinacoes' && (
        <CombinacoesScreen
          onVoltar={() => setTelaAtual('entrada')}
        />
      )}

    </>
  );
}
