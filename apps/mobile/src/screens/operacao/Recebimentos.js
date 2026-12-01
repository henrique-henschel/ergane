import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { espaco, grade, raio, tipo } from '../../../theme';
import { ValorDinheiro } from '../../components/Blocos';
import { FileiraChips } from '../../components/Controles';
import { Entrada } from '../../components/Movimento';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useSessao } from '../../auth/ProvedorSessao';
import { BotaoIcone, CartaoV4, ConsultaV4, FolhaV4, LinhaV4, NotaV4, OpcoesV4, TelaV4 } from '../../components/TelaV4';
import { useConsultaDeTela } from '../../hooks/useConsultaDeTela';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { consultarVendasNoPeriodo, dataDoNegocio, detalharVendas, rotuloDia, somarDias, textoMoeda, totalVendas } from '../../services/relatorios';
import { formatarDataApi, formatarEntradaData, paraDataApi } from '../../utils/data';
import { formatarEntradaDinheiro, paraCentavos } from '../../utils/dinheiro';
import { Botao, Campo } from '../acesso/componentes';

const opcoesReceber = [{ id: 'pendentes', rotulo: 'Pendentes' }, { id: 'movimentos', rotulo: 'Movimentos' }];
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
            <Entrada>
              <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>
                {pendentes ? (paginas > 1 ? 'Pendente nesta página' : 'Total pendente') : (paginas > 1 ? 'Recebido nesta página' : 'Total recebido')}
              </Text>
              <ValorDinheiro centavos={valorPagina} />
              <Text style={[tipo.corpo, { color: tema.tintaSuave }]}>
                {registros.length} {registros.length === 1 ? 'venda' : 'vendas'}{pendentes ? ' com saldo em aberto' : ' com recebimento informado'}
              </Text>
            </Entrada>
            <OpcoesV4 tema={tema} valor={aba} onChange={definirAba} opcoes={opcoesReceber} grupo="Situação do recebimento" segmentado />
            {registros.length > 0 ? (
              <CartaoV4 tema={tema} indice={1}>
                {registros.map(({ venda, valor }, indice) => {
                  const cliente = venda.clienteNome ?? venda.cliente?.nome;
                  return (
                    <LinhaV4 key={venda.id} tema={tema} divisoria={indice > 0}
                      avatar={cliente ? { nome: cliente } : undefined}
                      icone={cliente ? undefined : pendentes ? 'clock' : 'receive'} cor={pendentes ? tema.info : tema.azul}
                      rotulo={cliente ?? (venda.itens?.map(({ nome }) => nome).join(', ') || 'Venda')}
                      detalhe={`Venda #${String(venda.id).slice(-4)} · ${rotuloDia(venda.dataOcorrencia)}`} valor={textoMoeda(valor)}
                      onPress={() => abrirVenda(venda.id, pendentes)} />
                  );
                })}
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
      <FileiraChips tema={tema} opcoes={opcoesConferir} valor={filtro} onChange={definirFiltro} rotulo="Período da conferência" />
      {filtro === 'personalizado' && <>
        <Campo rotulo="De" value={entradaDe} onChangeText={(valor) => definirEntradaDe(formatarEntradaData(valor))}
          placeholder="DD/MM/AAAA" keyboardType="number-pad" />
        <Campo rotulo="Até" value={entradaAte} onChangeText={(valor) => definirEntradaAte(formatarEntradaData(valor))}
          placeholder="DD/MM/AAAA" keyboardType="number-pad" />
        {erroIntervalo && <NotaV4 tema={tema} cor={tema.erro}>{erroIntervalo}</NotaV4>}
        <Botao variante="secundario" onPress={aplicarPeriodo}>Aplicar período</Botao>
      </>}
      <Entrada style={styles.data}>
        <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>
          {de === ate ? dataExtensa(de) : `${rotuloDia(de)} – ${rotuloDia(ate)}`}
        </Text>
        <Text style={[tipo.corpo, { color: tema.tintaSuave }]}>Das 00:00 às 23:59, no fuso do negócio.</Text>
      </Entrada>
      <ConsultaV4 consulta={consulta} tema={tema}>{({ validas, canceladas, detalhes }) => (
        <>
          <CartaoV4 tema={tema} indice={1}>
            <LinhaV4 tema={tema} icone="list" cor={tema.sucesso} rotulo="Vendas válidas"
              detalhe={`${validas.length} no período`} valor={textoMoeda(totalVendas(validas))}
              onPress={() => router.push({ pathname: '/historico', params: { de, ate, situacao: 'VALIDA' } })} />
            <LinhaV4 tema={tema} divisoria icone="receive" cor={tema.azul} rotulo="Recebido informado"
              detalhe="Das vendas feitas no período" valor={textoMoeda(somarInformados(detalhes.map((venda) => paraCentavos(venda.totalRecebido))))} />
            <LinhaV4 tema={tema} divisoria icone="clock" cor={tema.info} rotulo="A receber agora" detalhe="Das vendas do período"
              valor={textoMoeda(somarInformados(detalhes.map((venda) => paraCentavos(venda.saldoEmAberto))))}
              onPress={() => router.push('/a-receber')} />
            <LinhaV4 tema={tema} divisoria icone="close" rotulo="Canceladas"
              detalhe={`${canceladas.length} ${canceladas.length === 1 ? 'venda' : 'vendas'}, fora da soma`} valor={textoMoeda(totalVendas(canceladas))}
              onPress={() => router.push({ pathname: '/historico', params: { de, ate, situacao: 'CANCELADA' } })} />
          </CartaoV4>
          <NotaV4 tema={tema}>Conferir só mostra o que foi registrado. Nada é lançado ou alterado aqui.</NotaV4>
          <Entrada indice={2} style={[styles.complementar, { backgroundColor: tema.superficie }]}>
            <Text style={[tipo.corpoForte, { color: tema.tinta }]}>Vendeu algo e não registrou?</Text>
            <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>
              Complete o dia com o valor que faltou ou com os itens, se você lembrar.
            </Text>
            <Botao variante="suave" icone="plus" tamanho="medio" onPress={() => router.push('/conferir/complementar')}>Complementar vendas</Botao>
          </Entrada>
        </>
      )}</ConsultaV4>
    </TelaV4>
  );
}

const modosComplemento = [{ id: 'valor', rotulo: 'Só o valor' }, { id: 'itens', rotulo: 'Com itens' }];
const formasComplemento = [
  { id: 'DINHEIRO', rotulo: 'Dinheiro' }, { id: 'PIX', rotulo: 'Pix' }, { id: 'CARTAO', rotulo: 'Cartão' }, { id: 'MISTURADO', rotulo: 'Misturado' },
];

export function Complementar() {
  const tema = useTema();
  const [modo, definirModo] = useState('valor');
  const [valor, definirValor] = useState('');
  const [forma, definirForma] = useState(null);
  return (
    <FolhaV4 titulo="Complementar vendas de hoje" subtitulo="Para o que foi vendido sem registro." destino="/conferir"
      rodape={(
        <>
          <Botao desabilitado rotulo="Adicionar complemento, indisponível">Adicionar complemento</Botao>
          <Botao variante="texto" onPress={() => router.replace('/vender')}>Registrar uma venda agora</Botao>
        </>
      )}>
      <OpcoesV4 tema={tema} segmentado grupo="Tipo de complemento" valor={modo} onChange={definirModo} opcoes={modosComplemento} />
      <Campo rotulo="Valor que faltou" prefixo="R$" keyboardType="number-pad" placeholder="0,00" value={valor}
        onChangeText={(texto) => definirValor(formatarEntradaDinheiro(texto))} />
      <View style={styles.grupo}>
        <Text style={[tipo.apoioForte, { color: tema.tinta }]}>
          Como foi pago? <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>(opcional)</Text>
        </Text>
        <OpcoesV4 tema={tema} quebrar grupo="Como foi pago" valor={forma} onChange={definirForma} opcoes={formasComplemento} />
      </View>
      <NotaV4 tema={tema}>Entra no valor vendido do dia, mas não conta como novas vendas nem como itens vendidos.</NotaV4>
      <NotaV4 tema={tema} cor={tema.atencao} icone="alert">O registro de complementos ainda não está disponível no serviço.</NotaV4>
    </FolhaV4>
  );
}

const dataExtensaFormato = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
function dataExtensa(iso) {
  const texto = dataExtensaFormato.format(new Date(`${iso}T12:00:00Z`)).replace('-feira', '');
  return texto[0].toLocaleUpperCase('pt-BR') + texto.slice(1);
}

const styles = StyleSheet.create({
  paginacao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espaco.x2 },
  data: { marginTop: espaco.x2, gap: espaco.x1 },
  complementar: { marginTop: grade.secaoConteudo, borderRadius: raio.r28, padding: espaco.x5, gap: espaco.x2 },
  grupo: { gap: espaco.x2 },
});
