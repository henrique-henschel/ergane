import { Redirect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { espaco, marca, medida, raio, SELOS, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { CartaoV4, ConsultaV4, NotaV4, TelaV4, voltarPara } from '../../components/TelaV4';
import { useConsultaDeTela } from '../../hooks/useConsultaDeTela';
import { criarApiAjustes } from '../../services/ajustes';
import { Icone, useOperacao } from '../acesso/componentes';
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
    <TelaV4 titulo="Equipe" onVoltar={() => voltarPara('/ajustes')}>
      <ConsultaV4 consulta={consulta} tema={tema}>
        {(membros) => membros.length > 0 ? (
          <CartaoV4 tema={tema}>
            {membros.map((membro, indice) => (
              <MembroEquipe
                key={membro.acessoId}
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
        Cada pessoa entra com a própria conta. Se um acesso for revogado, as vendas registradas continuam no histórico.
      </NotaV4>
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

function MembroEquipe({ membro, tema, divisoria, onPress }) {
  const papel = papeis[membro.papel];
  const corPapel = SELOS[papel?.selo]?.[tema.nome];
  const [fundoSelo, tintaSelo] = corPapel ? [corPapel.fundo, corPapel.tinta] : tema.neutro;
  const coresAvatar = {
    PROPRIETARIO: [marca.forest, marca.limeSuave],
    ADMINISTRADOR: tema.azul,
    FUNCIONARIO: tema.atencao,
  }[membro.papel] ?? tema.neutro;
  const iniciais = membro.nome.trim().split(/\s+/).slice(0, 2)
    .map((palavra) => Array.from(palavra)[0]).join('').toLocaleUpperCase('pt-BR');
  const Componente = onPress ? Pressable : View;
  return (
    <Componente
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={onPress ? 'Abre a confirmação para revogar o acesso' : undefined}
      onPress={onPress}
      style={[styles.linha, divisoria && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tema.linha }]}
    >
      <View importantForAccessibility="no" style={[styles.avatar, { backgroundColor: coresAvatar[0] }]}>
        <Text maxFontSizeMultiplier={1.3} style={[tipo.apoioForte, { color: coresAvatar[1] }]}>{iniciais}</Text>
      </View>
      <View style={styles.dados}>
        <Text numberOfLines={2} style={[tipo.corpo, { color: tema.tinta }]}>{membro.nome}</Text>
        <Text maxFontSizeMultiplier={1.3} style={[tipo.selo, styles.selo, { backgroundColor: fundoSelo, color: tintaSelo }]}>
          {papel?.rotulo ?? membro.papel}
        </Text>
      </View>
      {onPress && <Icone nome="chev" tamanho={espaco.x4} cor={tema.tintaMuitoFraca} />}
    </Componente>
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
  linha: {
    flexDirection: 'row', alignItems: 'center', minHeight: medida.linha,
    paddingVertical: espaco.x3, paddingHorizontal: espaco.x4, gap: espaco.x4,
  },
  avatar: {
    width: medida.avatar, height: medida.avatar, alignItems: 'center',
    justifyContent: 'center', borderRadius: raio.pilula,
  },
  dados: { flex: 1, minWidth: 0 },
  selo: {
    alignSelf: 'flex-start', paddingHorizontal: espaco.x2,
    paddingVertical: espaco.x1, borderRadius: raio.pilula, overflow: 'hidden',
  },
});
