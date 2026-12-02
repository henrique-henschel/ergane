import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import { espaco, raio, temas, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { TituloSecao } from '../../components/Blocos';
import { Entrada } from '../../components/Movimento';
import { CartaoV4, LinhaV4, NotaV4, TelaV4 } from '../../components/TelaV4';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { listarOperacoes } from '../../offline/banco';
import { Botao, Icone } from '../acesso/componentes';

/**
 * Sincronização (Sincronizacao.png). O app ainda não guarda vendas offline: a lista mostra o que existe
 * neste aparelho (confirmação pendente e venda com catálogo desatualizado), com os selos do design.
 */
export default function Sincronizacao() {
  const tema = useTema();
  const negocio = useNegocio();
  const [operacoes, setOperacoes] = useState([]);
  const atualizarLista = useCallback(async () => {
    setOperacoes(await listarOperacoes(negocio.contaId).catch(() => []));
  }, [negocio.contaId]);
  useEffect(() => { atualizarLista(); }, [atualizarLista]);
  const registros = [
    negocio.tentativaPendente && {
      id: 'pendente', rotulo: 'Venda com confirmação pendente', detalhe: 'Neste aparelho · confira usando a mesma tentativa',
      selo: 'Pendente', icone: 'list', rota: '/vender/revisar',
    },
    negocio.revisaoDesatualizada && {
      id: 'conflito', rotulo: 'Venda com alterações no catálogo', detalhe: 'Precisa de revisão',
      selo: 'Conflito', icone: 'alert', cor: tema.atencao, rota: '/sincronizacao/conflito',
    },
  ].filter(Boolean).concat(operacoes.map((op) => ({
    id: op.id,
    rotulo: op.tipo === 'VENDA' ? 'Venda salva neste aparelho' : 'Movimentação de estoque',
    detalhe: op.erro || 'Aguardando confirmação do servidor',
    selo: op.estado === 'CONFLITO' ? 'Precisa de atenção' : op.estado === 'ERRO' ? 'Falha temporária' : 'Pendente',
    icone: op.estado === 'CONFLITO' ? 'alert' : 'list',
    rota: '/sincronizacao/conflito',
  })));

  return (
    <TelaV4 titulo="Sincronização" gap={0}
      rodape={registros.length ? (
        <Botao icone="sync" onPress={async () => { await negocio.sincronizarPendentes(); await atualizarLista(); }}>
          {negocio.redeDisponivel ? 'Sincronizar agora' : 'Sem conexão · tentar depois'}
        </Botao>
      ) : <Botao variante="secundario" icone="list" onPress={() => router.push('/historico')}>Ver histórico de vendas</Botao>}>
      <Entrada style={[styles.faixa, { backgroundColor: temas.claro.cta }]}>
        <View style={[styles.iconeFaixa, { backgroundColor: temas.escuro.elevada }]}>
          <Icone nome={registros.length ? 'cloudoff' : 'check'} cor={temas.escuro.tinta} />
        </View>
        <View style={styles.flexivel}>
          <Text style={[tipo.corpoForte, { color: temas.escuro.tinta }]}>
            {registros.length ? 'Envio pendente' : 'Tudo enviado'}
          </Text>
          <Text style={[tipo.apoio, { color: temas.escuro.tintaSuave }]}>
            {negocio.offline ? 'Acesso offline autorizado. Dados locais podem estar desatualizados.'
              : registros.length ? 'Você pode continuar vendendo. O registro fica salvo neste aparelho.' : 'Nenhuma confirmação pendente neste aparelho.'}
          </Text>
        </View>
      </Entrada>

      <TituloSecao titulo={`${registros.length} ${registros.length === 1 ? 'registro' : 'registros'} deste aparelho`} />
      {registros.length ? (
      <CartaoV4 tema={tema} indice={1}>
          {registros.map((registro, indice) => (
            <LinhaV4 key={registro.id} tema={tema} divisoria={indice > 0} icone={registro.icone} cor={registro.cor}
              rotulo={registro.rotulo} selo={registro.selo} detalhe={registro.detalhe}
              onPress={() => router.push(registro.rota === '/sincronizacao/conflito'
                ? { pathname: registro.rota, params: { id: registro.id } } : registro.rota)} />
          ))}
        </CartaoV4>
      ) : <NotaV4 tema={tema} icone="check" cor={tema.sucesso}>Nada aguardando envio.</NotaV4>}

      <View style={styles.notas}>
        <NotaV4 tema={tema} cor={tema.sucesso} icone="check">
          Cada registro tem um código próprio e é enviado uma única vez, mesmo que a conexão caia no meio.
        </NotaV4>
        <NotaV4 tema={tema}>Vendas feitas totalmente sem conexão ainda não ficam guardadas para envio posterior.</NotaV4>
      </View>
    </TelaV4>
  );
}

/** Revisar conflito (Conflito.png): explica o conflito e leva à revisão dos itens da venda. */
export function Conflito() {
  const tema = useTema();
  const negocio = useNegocio();
  const ativo = negocio.revisaoDesatualizada;
  const [operacao, setOperacao] = useState(null);
  const { id: idOperacao } = useLocalSearchParams();
  useEffect(() => {
    if (!idOperacao) return;
    listarOperacoes(negocio.contaId, ['CONFLITO', 'ERRO']).then((lista) => {
      setOperacao(lista.find((item) => item.id === idOperacao) ?? null);
    }).catch(() => setOperacao(null));
  }, [idOperacao, negocio.contaId]);

  return (
    <TelaV4 titulo="Revisar conflito" gap={espaco.x6}
      rodape={<Botao onPress={() => router.dismissTo(ativo ? '/vender/revisar' : '/sincronizacao')}>
        {ativo ? 'Revisar itens da venda' : 'Voltar para sincronização'}
      </Botao>}>
      <Entrada style={styles.titulo}>
        <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>
        {operacao ? 'Esta operação precisa de atenção' : ativo ? 'O catálogo mudou durante a venda' : 'Nenhum conflito agora'}
        </Text>
        <Text style={[tipo.corpo, { color: tema.tintaSuave }]}>
          {operacao
            ? `A operação continua salva neste aparelho. O servidor informou: ${operacao.erro || 'não foi possível aplicá-la automaticamente.'}`
            : ativo
            ? 'Enquanto você montava a venda, algum produto mudou de preço, foi arquivado ou ficou sem estoque no servidor.'
            : 'Quando uma venda precisar de revisão, ela aparece em Sincronização.'}
        </Text>
      </Entrada>
      {ativo && !operacao && (
        <Entrada indice={1} style={styles.comparar}>
          <View style={[styles.cartao, { backgroundColor: tema.superficie }]}>
            <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Venda neste aparelho</Text>
            <Text style={[tipo.secao, { color: tema.tinta }]}>Itens da revisão</Text>
          </View>
          <View style={[styles.cartao, { backgroundColor: tema.atencao[0] }]}>
            <Text style={[tipo.apoio, { color: tema.atencao[1] }]}>No servidor</Text>
            <Text style={[tipo.secao, { color: tema.atencao[1] }]}>Catálogo atual</Text>
          </View>
        </Entrada>
      )}
      <NotaV4 tema={tema} cor={operacao || ativo ? tema.atencao : tema.info} icone={operacao || ativo ? 'alert' : 'info'}>
        {operacao ? 'Os dados e a chave da operação foram preservados. Não confirme outra venda para substituir esta.'
          : ativo ? 'Nada é resolvido em silêncio: abra a revisão para atualizar os itens e escolher como seguir.'
          : 'Conflitos nunca são resolvidos automaticamente.'}
      </NotaV4>
    </TelaV4>
  );
}

const styles = StyleSheet.create({
  flexivel: { flex: 1, minWidth: 0 },
  faixa: { borderRadius: raio.r28, padding: espaco.x4, flexDirection: 'row', alignItems: 'center', gap: espaco.x3 },
  iconeFaixa: { width: espaco.x10, height: espaco.x10, borderRadius: espaco.x5, alignItems: 'center', justifyContent: 'center' },
  notas: { marginTop: espaco.x4, gap: espaco.x3 },
  titulo: { gap: espaco.x2 },
  comparar: { flexDirection: 'row', gap: espaco.x4 },
  cartao: { flex: 1, minWidth: 0, borderRadius: raio.r28, padding: espaco.x4, gap: espaco.x1 },
});
