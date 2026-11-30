import { router } from 'expo-router';
import { Text } from 'react-native';
import { tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { CartaoV4, LinhaV4, NotaV4, TelaV4 } from '../../components/TelaV4';
import { useNegocio } from '../../negocio/ProvedorNegocio';
import { Botao } from '../acesso/componentes';

export default function Sincronizacao() {
  const tema = useTema();
  const negocio = useNegocio();

  return (
    <TelaV4 titulo="Sincronização">
      <Text accessibilityRole="header" style={[tipo.secao, { color: tema.tinta }]}>Registros deste aparelho</Text>
      {negocio.tentativaPendente || negocio.revisaoDesatualizada ? (
        <CartaoV4 tema={tema}>
          {negocio.tentativaPendente && <LinhaV4 tema={tema} rotulo="Venda com confirmação pendente"
            detalhe="Confira o registro usando a mesma tentativa." icone="sync" cor={tema.azul}
            onPress={() => router.push('/vender/revisar')} />}
          {negocio.revisaoDesatualizada && <LinhaV4 tema={tema} rotulo="Venda com alterações no catálogo"
            detalhe="Revise os itens antes de confirmar." icone="alert" cor={tema.atencao}
            onPress={() => router.push('/sincronizacao/conflito')} />}
        </CartaoV4>
      ) : <NotaV4 tema={tema} cor={tema.sucesso} icone="check">Nenhuma confirmação pendente nesta sessão.</NotaV4>}
      <NotaV4 tema={tema}>O envio de vendas salvas sem conexão está indisponível neste serviço.</NotaV4>
      <Botao variante="secundario" onPress={() => router.push('/historico')}>Ver histórico de vendas</Botao>
    </TelaV4>
  );
}

export function Conflito() {
  const tema = useTema();
  const negocio = useNegocio();
  const ativo = negocio.revisaoDesatualizada;

  return (
    <TelaV4 titulo="Revisar conflito" rodape={<Botao onPress={() => router.dismissTo(ativo ? '/vender/revisar' : '/sincronizacao')}>
      {ativo ? 'Revisar itens da venda' : 'Voltar para sincronização'}
    </Botao>}>
      <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>
        {ativo ? 'O catálogo mudou' : 'Nenhum conflito disponível'}
      </Text>
      <NotaV4 tema={tema} cor={ativo ? tema.atencao : tema.info} icone={ativo ? 'alert' : 'info'}>
        {ativo ? 'Abra a revisão para atualizar o catálogo e conferir a disponibilidade dos produtos.'
          : 'Quando houver uma confirmação que precise de revisão, ela aparecerá em Sincronização.'}
      </NotaV4>
    </TelaV4>
  );
}
