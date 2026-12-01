import { Redirect } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { marca, medida, raio, SELOS, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { Entrada } from '../../components/Movimento';
import { CartaoV4, ConsultaV4, LinhaV4, NotaV4, TelaV4, voltarPara } from '../../components/TelaV4';
import { useConsultaDeTela } from '../../hooks/useConsultaDeTela';
import { criarApiAjustes } from '../../services/ajustes';
import { Botao, useOperacao } from '../acesso/componentes';
import { DetalheAjuste } from './Ajustes';

const papeis = {
  PROPRIETARIO: { rotulo: 'Proprietário', selo: 'Proprietária' },
  ADMINISTRADOR: { rotulo: 'Administrador', selo: 'Administrador' },
  FUNCIONARIO: { rotulo: 'Funcionário', selo: 'Funcionária' },
};

export default function Equipe({ contaId, requisitar }) {
  const tema = useTema();
  const api = useMemo(() => criarApiAjustes(requisitar, contaId), [requisitar, contaId]);
  const consulta = useConsultaDeTela(api.equipe);
  const [alvo, setAlvo] = useState(null);
  const [confirmado, setConfirmado] = useState('');

  if (consulta.erro?.status === 403) return <Redirect href="/restrito" />;

  return (
    <TelaV4 titulo="Equipe" onVoltar={() => voltarPara('/ajustes')}
      rodape={<Botao icone="plus" desabilitado rotulo="Convidar pessoa, indisponível no app">Convidar pessoa</Botao>}>
      <ConsultaV4 consulta={consulta} tema={tema}>
        {(membros) => membros.length > 0 ? (
          <CartaoV4 tema={tema}>
            {membros.map((membro, indice) => (
              <MembroEquipe
                key={membro.acessoId}
                indice={indice}
                membro={membro}
                tema={tema}
                divisoria={indice > 0}
                onPress={membro.podeRevogar ? () => {
                  setConfirmado('');
                  setAlvo(membro);
                } : undefined}
              />
            ))}
          </CartaoV4>
        ) : <NotaV4 tema={tema}>Nenhum acesso listado para este negócio.</NotaV4>}
      </ConsultaV4>
      {confirmado && <NotaV4 tema={tema} cor={tema.sucesso} icone="check">{confirmado}</NotaV4>}
      <NotaV4 tema={tema}>
        Cada pessoa entra com a própria conta. Quem sai da equipe perde o acesso, mas as vendas que registrou continuam no histórico.
      </NotaV4>
      <NotaV4 tema={tema} cor={tema.atencao} icone="mail">Convites por e-mail ainda não estão disponíveis no app.</NotaV4>
      {alvo && (
        <RevogarMembro
          tema={tema}
          membro={alvo}
          onFechar={() => setAlvo(null)}
          onRevogar={async (senha) => {
            await api.removerAcesso(alvo.acessoId, senha);
            setAlvo(null);
            setConfirmado('Acesso revogado.');
            consulta.recarregar();
          }}
        />
      )}
    </TelaV4>
  );
}

function MembroEquipe({ membro, tema, divisoria, onPress, indice }) {
  const papel = papeis[membro.papel];
  const corPapel = SELOS[papel?.selo]?.[tema.nome];
  const coresAvatar = {
    PROPRIETARIO: [marca.forest, marca.limeSuave],
    ADMINISTRADOR: tema.azul,
    FUNCIONARIO: tema.atencao,
  }[membro.papel] ?? tema.neutro;
  const iniciais = membro.nome.trim().split(/s+/).slice(0, 2)
    .map((palavra) => Array.from(palavra)[0]).join('').toLocaleUpperCase('pt-BR');
  return (
    <Entrada indice={indice}>
      <LinhaV4 tema={tema} divisoria={divisoria} rotulo={membro.nome} onPress={onPress}
        detalhe={membro.email ?? undefined}
        selo={{ texto: papel?.rotulo ?? membro.papel, cor: corPapel ? [corPapel.fundo, corPapel.tinta] : tema.neutro }}
        rotuloAcessivel={`${membro.nome}, ${papel?.rotulo ?? membro.papel}${onPress ? '. Abre a confirmação para revogar o acesso' : ''}`}
        lead={(
          <View importantForAccessibility="no" style={[styles.avatar, { backgroundColor: coresAvatar[0] }]}>
            <Text maxFontSizeMultiplier={1.3} style={[tipo.apoioForte, { color: coresAvatar[1] }]}>{iniciais}</Text>
          </View>
        )} />
    </Entrada>
  );
}

function RevogarMembro({ tema, membro, onFechar, onRevogar }) {
  const [senha, setSenha] = useState('');
  const operacao = useOperacao();

  return (
    <DetalheAjuste
      tema={tema}
      titulo="Revogar acesso"
      descricao={`Remover o acesso de ${membro.nome} a este negócio?`}
      campos={[{
        id: 'senha', rotulo: 'Confirme sua senha', valor: senha, aoAlterar: setSenha,
        senha: true, maxLength: 200, autoComplete: 'current-password',
      }]}
      ocupado={operacao.carregando}
      erro={operacao.erro?.message}
      textoConfirmar="Revogar acesso"
      aoFechar={onFechar}
      aoConfirmar={() => operacao.executar(async () => {
        if (!senha) throw new Error('Informe sua senha para confirmar.');
        await onRevogar(senha);
      })}
    />
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: medida.avatar, height: medida.avatar, alignItems: 'center',
    justifyContent: 'center', borderRadius: raio.pilula,
  },
});
