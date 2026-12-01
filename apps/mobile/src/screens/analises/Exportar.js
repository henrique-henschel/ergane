import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Text, StyleSheet, View } from 'react-native';
import { tipo, espaco } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useSessao } from '../../auth/ProvedorSessao';
import { Radio } from '../../components/Controles';
import { CartaoV4, FolhaV4, LinhaV4, NotaV4, OpcoesV4 } from '../../components/TelaV4';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { salvarRelatorio } from '../../services/exportarRelatorio';
import { consultarVendasNoPeriodo, dataDoNegocio, detalharVendas, mesDoRelatorio, rotuloDia } from '../../services/relatorios';
import { formatarDataApi } from '../../utils/data';
import { Botao, useOperacao } from '../acesso/componentes';

const conjuntos = [
  { id: 'vendas', rotulo: 'Vendas', detalhe: 'Datas, valores e situação', icone: 'list' },
  { id: 'recebimentos', rotulo: 'Recebimentos', detalhe: 'Totais informados por venda', icone: 'receive' },
  { id: 'produtos', rotulo: 'Produtos e estoque', detalhe: 'Catálogo ativo e saldo atual', icone: 'box' },
];

const formatos = [{ id: 'pdf', rotulo: 'PDF para ler' }, { id: 'csv', rotulo: 'CSV para planilha' }];
const decimal = (valor) => valor == null ? '' : String(valor).replace('.', ',');
const situacao = { VALIDA: 'Válida', CANCELADA: 'Cancelada' };
const datasIso = /^\d{4}-\d{2}-\d{2}$/;
const intervaloValido = (de, ate) => typeof de === 'string' && typeof ate === 'string'
  && [de, ate].every((dia) => datasIso.test(dia) && Number.isFinite(Date.parse(dia))
    && new Date(dia).toISOString().slice(0, 10) === dia) && de <= ate;
const filtrosPermitidos = {
  situacao: ['VALIDA', 'CANCELADA'],
  origem: ['ATENDIMENTO', 'OFFLINE', 'ENCOMENDA', 'COMPLEMENTO'],
  formaPagamentoInformada: ['DINHEIRO', 'PIX', 'CARTAO_DEBITO', 'CARTAO_CREDITO', 'OUTRA'],
};

async function coletar(requisitar, conjunto, periodo) {
  if (conjunto === 'produtos') {
    const registros = [];
    for (let pagina = 0; ; pagina += 1) {
      const resposta = await requisitar(`/api/produtos?tamanho=100&pagina=${pagina}`);
      if (!Array.isArray(resposta?.registros) || !Number.isSafeInteger(resposta?.totalPaginas)) {
        throw new Error('O catálogo não chegou completo. Tente de novo.');
      }
      registros.push(...resposta.registros);
      if (pagina + 1 >= resposta.totalPaginas) break;
    }
    return {
      colunas: ['Produto', 'Diferenciador', 'Preço de venda (R$)', 'Saldo'],
      registros: registros.map((produto) => [
        produto.nome, produto.diferenciador, decimal(produto.precoVenda), decimal(produto.quantidade?.saldoReferencia),
      ]),
    };
  }
  const { registros } = await consultarVendasNoPeriodo(requisitar, periodo);
  if (conjunto === 'recebimentos') {
    const detalhes = await detalharVendas(requisitar, registros.filter((venda) => venda.situacao === 'VALIDA'));
    return {
      colunas: ['Venda', 'Data da venda', 'Total recebido (R$)', 'Saldo em aberto (R$)'],
      registros: detalhes.map((venda) => [
        venda.id, formatarDataApi(venda.dataOcorrencia), decimal(venda.totalRecebido), decimal(venda.saldoEmAberto),
      ]),
    };
  }
  return {
    colunas: ['Venda', 'Data', 'Horário', 'Valor (R$)', 'Situação'],
    registros: registros.map((venda) => [
      venda.id, formatarDataApi(venda.dataOcorrencia), venda.horaOcorrencia, decimal(venda.valor), situacao[venda.situacao],
    ]),
  };
}

export default function Exportar() {
  const tema = useTema();
  const { conta } = useSessao();
  const { requisitar } = useNegocio();
  const parametros = useLocalSearchParams();
  const hoje = dataDoNegocio(conta?.fusoHorario);
  const [conjunto, definirConjunto] = useState('vendas');
  const [formato, definirFormato] = useState('pdf');
  const periodoValido = intervaloValido(parametros.de, parametros.ate);
  const filtros = Object.fromEntries(Object.entries(filtrosPermitidos).flatMap(([nome, valores]) => (
    valores.includes(parametros[nome]) ? [[nome, parametros[nome]]] : []
  )));
  if (typeof parametros.produtoId === 'string' && /^[a-f0-9-]{36}$/i.test(parametros.produtoId)) {
    filtros.produtoId = parametros.produtoId;
  }
  const doHistorico = parametros.historico === 'true' || periodoValido;
  const [idPeriodo, definirPeriodo] = useState(doHistorico ? 'selecionado' : 'atual');
  const periodoSelecionado = periodoValido ? {
    de: parametros.de, ate: parametros.ate, rotulo: `${rotuloDia(parametros.de)} – ${rotuloDia(parametros.ate)}`,
  } : { rotulo: 'Todo o período' };
  const periodos = [
    ...(doHistorico ? [{ id: 'selecionado', ...periodoSelecionado }] : []),
    { id: 'atual', ...mesDoRelatorio(hoje, 0) },
    { id: 'anterior', ...mesDoRelatorio(hoje, -1) },
  ];
  const periodo = periodos.find(({ id }) => id === idPeriodo) ?? periodos[0];
  const operacao = useOperacao();

  function exportar() {
    return operacao.executar(async () => {
      let janela;
      if (Platform.OS === 'web' && formato === 'pdf') {
        janela = window.open('', '_blank');
        if (!janela) throw new Error('Permita a abertura da janela de impressão e tente de novo.');
        janela.opener = null;
        janela.document.title = 'Preparando relatório';
        janela.document.body.textContent = 'Preparando relatório…';
      }
      try {
        const dados = await coletar(requisitar, conjunto, { ...periodo, ...filtros });
        await salvarRelatorio({
          ...dados, formato, janela,
          periodo: conjunto === 'produtos' ? 'Consulta do catálogo atual' : periodo.rotulo,
          titulo: 'Ergane · ' + conjuntos.find(({ id }) => id === conjunto).rotulo,
        });
      } catch (erro) {
        janela?.close();
        throw erro;
      }
    });
  }

  const opcoes = (itens) => itens.map((item) => ({ ...item, desabilitado: operacao.carregando }));

  return (
    <FolhaV4 titulo="Exportar relatório" subtitulo="Recurso do plano Avança." destino="/analises"
      bloqueada={operacao.carregando}
      rodape={(
        <>
          <Botao icone="download" carregando={operacao.carregando} haptico="sucesso" onPress={exportar}>Gerar arquivo</Botao>
          <Botao variante="texto" desabilitado={operacao.carregando} onPress={() => router.replace('/avanca')}>Conhecer o plano Avança</Botao>
        </>
      )}>
      <CartaoV4 tema={tema}>
        {conjuntos.map(({ id, rotulo, detalhe, icone }, indice) => (
          <LinhaV4 key={id} tema={tema} divisoria={indice > 0} rotulo={rotulo} detalhe={detalhe}
            icone={icone} direita={<Radio marcado={conjunto === id} tema={tema} />}
            rotuloAcessivel={`${rotulo}${conjunto === id ? ', selecionado' : ''}`}
            onPress={operacao.carregando ? undefined : () => definirConjunto(id)} />
        ))}
      </CartaoV4>
      {conjunto !== 'produtos' && (
        <>
          <View style={styles.grupo}>
            <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Período</Text>
            <OpcoesV4 tema={tema} grupo="Período" quebrar valor={idPeriodo} onChange={definirPeriodo}
              opcoes={opcoes(periodos.map(({ id, rotulo }) => ({ id, rotulo: rotulo[0].toLocaleUpperCase('pt-BR') + rotulo.slice(1) })))} />
          </View>
          {Object.keys(filtros).length > 0 && <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>
            Os filtros vindos do histórico também serão aplicados.
          </Text>}
        </>
      )}
      <View style={styles.grupo}>
        <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Formato</Text>
        <OpcoesV4 tema={tema} grupo="Formato" segmentado valor={formato} onChange={definirFormato} opcoes={opcoes(formatos)} />
      </View>
      <NotaV4 tema={tema}>{conjunto === 'recebimentos'
        ? 'O período filtra a data da venda. Os totais incluem recebimentos informados em qualquer data.'
        : 'O arquivo contém os dados disponíveis na consulta.'}</NotaV4>
      {operacao.erro && <NotaV4 tema={tema} cor={tema.erro} icone="alert">{operacao.erro.message}</NotaV4>}
    </FolhaV4>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: espaco.x2 },
});
