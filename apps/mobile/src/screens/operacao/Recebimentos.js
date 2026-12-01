import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { espaco, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useSessao } from '../../auth/ProvedorSessao';
import { BotaoIcone, CartaoV4, ConsultaV4, FolhaV4, LinhaV4, NotaV4, OpcoesV4, TelaV4 } from '../../components/TelaV4';
import { useConsultaDeTela } from '../../hooks/useConsultaDeTela';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { consultarVendasNoPeriodo, dataDoNegocio, detalharVendas, rotuloDia, somarDias, textoMoeda, totalVendas } from '../../services/relatorios';
import { formatarDataApi, formatarEntradaData, paraDataApi } from '../../utils/data';
import { paraCentavos } from '../../utils/dinheiro';
import { Botao, Campo } from '../acesso/componentes';

const opcoesReceber = [{ id: 'pendentes', rotulo: 'Pendentes' }, { id: 'movimentos', rotulo: 'Recebimentos' }];
const opcoesConferir = [
  { id: 'hoje', rotulo: 'Hoje' }, { id: 'ontem', rotulo: 'Ontem' },
  { id: 'semana', rotulo: 'Esta semana' }, { id: 'personalizado', rotulo: 'Escolher período' },
];

function abrirVenda(id, receber = false) {
  router.push({ pathname: receber ? '/historico/[id]/recebimento' : '/historico/[id]', params: { id } });
}

function somarInformados(valores) {
  const presentes = valores.filter((valor) => valor != null);
  return presentes.length ? presentes.reduce((total, valor) => total + valor, 0) : null;
}

export function AReceber() {
  const tema = useTema();
  const { requisitar } = useNegocio();
  const [aba, definirAba] = useState('pendentes');
  const [pagina, definirPagina] = useState(0);
  const consulta = useConsultaDeTela(useCallback(async (signal) => {
    const historico = await requisitar(`/api/vendas?situacao=VALIDA&tamanho=20&pagina=${pagina}`, { sinal: signal });
    const vendas = await detalharVendas(requisitar, historico.registros, signal);
    return { vendas, paginas: historico.totalPaginas };
  }, [pagina, requisitar]));

  return (
    <TelaV4 titulo="A receber">
      <OpcoesV4 tema={tema} valor={aba} onChange={definirAba} opcoes={opcoesReceber} grupo="Situação do recebimento" />
      <ConsultaV4 consulta={consulta} tema={tema}>{({ vendas, paginas }) => {
        const pendentes = aba === 'pendentes';
        const registros = vendas.map((venda) => ({
          venda, valor: paraCentavos(pendentes ? venda.saldoEmAberto : venda.totalRecebido),
        })).filter(({ valor }) => valor != null && valor > 0);
        const valorPagina = vendas.length ? somarInformados(vendas.map((venda) => paraCentavos(
          pendentes ? venda.saldoEmAberto : venda.totalRecebido,
        ))) : 0;
        return (
          <>
            <View>
              <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{pendentes ? 'Saldo pendente nesta página' : 'Recebido nesta página'}</Text>
              <Text maxFontSizeMultiplier={1.2} style={[valorPagina == null ? tipo.secao : tipo.dinheiro, { color: tema.tinta }]}>{textoMoeda(valorPagina)}</Text>
            </View>
            {registros.length > 0 ? (
              <CartaoV4 tema={tema}>
                {registros.map(({ venda, valor }, indice) => (
                  <LinhaV4 key={venda.id} tema={tema} divisoria={indice > 0} icone={pendentes ? 'clock' : 'receive'}
                    cor={pendentes ? tema.info : tema.azul} rotulo={`Venda · ${rotuloDia(venda.dataOcorrencia)}`}
                    detalhe={venda.itens?.map(({ nome }) => nome).join(', ')} valor={textoMoeda(valor)}
                    onPress={() => abrirVenda(venda.id, pendentes)} />
                ))}
              </CartaoV4>
            ) : <NotaV4 tema={tema}>{pendentes ? 'Nenhum saldo em aberto informado nesta página.' : 'Nenhum recebimento informado nesta página.'}</NotaV4>}
            {paginas > 1 && <View style={styles.paginacao}>
              <BotaoIcone nome="back" rotulo="Página anterior" tema={tema}
                onPress={() => definirPagina(pagina - 1)} desabilitado={pagina === 0} />
              <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Página {pagina + 1} de {paginas}</Text>
              <BotaoIcone nome="chev" rotulo="Próxima página" tema={tema}
                onPress={() => definirPagina(pagina + 1)} desabilitado={pagina >= paginas - 1} />
            </View>}
          </>
        );
      }}</ConsultaV4>
    </TelaV4>
  );
}

export function Conferir() {
  const tema = useTema();
  const { conta } = useSessao();
  const { requisitar } = useNegocio();
  const [filtro, definirFiltro] = useState('hoje');
  const hoje = dataDoNegocio(conta?.fusoHorario);
  const diaDaSemana = new Date(`${hoje}T00:00:00Z`).getUTCDay();
  const segunda = somarDias(hoje, -((diaDaSemana + 6) % 7));
  const [entradaDe, definirEntradaDe] = useState(() => formatarDataApi(hoje));
  const [entradaAte, definirEntradaAte] = useState(() => formatarDataApi(hoje));
  const [intervalo, definirIntervalo] = useState({ de: hoje, ate: hoje });
  const [erroIntervalo, definirErroIntervalo] = useState(null);
  const de = filtro === 'personalizado' ? intervalo.de
    : filtro === 'semana' ? segunda : filtro === 'ontem' ? somarDias(hoje, -1) : hoje;
  const ate = filtro === 'personalizado' ? intervalo.ate : filtro === 'semana' ? hoje : de;
  const consulta = useConsultaDeTela(useCallback(async (signal) => {
    const { registros } = await consultarVendasNoPeriodo(requisitar, { de, ate, signal });
    const validas = registros.filter(({ situacao }) => situacao === 'VALIDA');
    const canceladas = registros.filter(({ situacao }) => situacao === 'CANCELADA');
    return { validas, canceladas, detalhes: await detalharVendas(requisitar, validas, signal) };
  }, [ate, de, requisitar]));

  function aplicarPeriodo() {
    const inicio = paraDataApi(entradaDe);
    const fim = paraDataApi(entradaAte);
    if (!inicio || !fim || inicio > fim || fim > hoje) {
      definirErroIntervalo('Informe datas válidas, em ordem e até hoje.');
      return;
    }
    definirErroIntervalo(null);
    definirIntervalo({ de: inicio, ate: fim });
  }

  return (
    <TelaV4 titulo="Conferir" direita={<BotaoIcone nome="download" rotulo="Exportar relatório" tema={tema}
      onPress={() => router.push({ pathname: '/exportar', params: { de, ate } })} />}>
      <OpcoesV4 tema={tema} opcoes={opcoesConferir} valor={filtro} onChange={definirFiltro} grupo="Período da conferência" />
      {filtro === 'personalizado' && <>
        <Campo rotulo="De" value={entradaDe} onChangeText={(valor) => definirEntradaDe(formatarEntradaData(valor))}
          placeholder="DD/MM/AAAA" keyboardType="number-pad" />
        <Campo rotulo="Até" value={entradaAte} onChangeText={(valor) => definirEntradaAte(formatarEntradaData(valor))}
          placeholder="DD/MM/AAAA" keyboardType="number-pad" />
        {erroIntervalo && <NotaV4 tema={tema} cor={tema.erro}>{erroIntervalo}</NotaV4>}
        <Botao variante="secundario" onPress={aplicarPeriodo}>Aplicar período</Botao>
      </>}
      <Text style={[tipo.secao, { color: tema.tinta }]}>{de === ate ? rotuloDia(de) : `${rotuloDia(de)} – ${rotuloDia(ate)}`}</Text>
      <ConsultaV4 consulta={consulta} tema={tema}>{({ validas, canceladas, detalhes }) => (
        <>
          <CartaoV4 tema={tema}>
            <LinhaV4 tema={tema} icone="list" cor={tema.sucesso} rotulo="Vendas válidas"
              detalhe={`${validas.length} no período`} valor={textoMoeda(totalVendas(validas))}
              onPress={() => router.push({ pathname: '/historico', params: { de, ate, situacao: 'VALIDA' } })} />
            <LinhaV4 tema={tema} divisoria icone="receive" cor={tema.azul} rotulo="Recebido informado"
              detalhe="Das vendas feitas no período" valor={textoMoeda(somarInformados(detalhes.map((venda) => paraCentavos(venda.totalRecebido))))} />
            <LinhaV4 tema={tema} divisoria icone="clock" cor={tema.info} rotulo="A receber"
              valor={textoMoeda(somarInformados(detalhes.map((venda) => paraCentavos(venda.saldoEmAberto))))}
              onPress={() => router.push('/a-receber')} />
            <LinhaV4 tema={tema} divisoria icone="close" rotulo="Canceladas"
              detalhe={`${canceladas.length} no período`} valor={textoMoeda(totalVendas(canceladas))} />
          </CartaoV4>
          <NotaV4 tema={tema}>A conferência mostra os registros disponíveis no histórico.</NotaV4>
          <Botao variante="secundario" icone="plus" onPress={() => router.push('/conferir/complementar')}>Complementar vendas</Botao>
        </>
      )}</ConsultaV4>
    </TelaV4>
  );
}

export function Complementar() {
  const tema = useTema();
  return (
    <FolhaV4 titulo="Complementar vendas" subtitulo="Para o que foi vendido sem registro." destino="/conferir">
      <NotaV4 tema={tema}>O registro de complementos está indisponível neste serviço.</NotaV4>
      <Botao variante="secundario" onPress={() => router.replace('/vender')}>Registrar nova venda</Botao>
    </FolhaV4>
  );
}

const styles = StyleSheet.create({
  paginacao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espaco.x2 },
});
