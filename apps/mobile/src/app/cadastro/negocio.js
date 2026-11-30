import { Redirect, router } from 'expo-router';
import { useCadastro } from '../../components/DadosCadastro';
import { useSessao } from '../../auth/ProvedorSessao';
import { CriarNegocio } from '../../screens/acesso';

export default function RotaCriarNegocio() {
  const { dados, definirErros, nomeConta, definirNomeConta } = useCadastro();
  const { cadastrar } = useSessao();

  if (!dados) return <Redirect href="/cadastro" />;

  return (
    <CriarNegocio
      nomeInicial={nomeConta}
      onVoltar={() => router.dismissTo('/cadastro')}
      onCriar={async (nome, liberarSaida) => {
        definirNomeConta(nome);
        try {
          await cadastrar({ ...dados, nomeConta: nome });
          liberarSaida();
        } catch (erro) {
          if (erro.campos?.nome || erro.campos?.email || erro.campos?.senha) {
            definirErros(erro.campos);
            liberarSaida();
            router.dismissTo('/cadastro');
            return;
          }
          if (!erro.cadastroConcluido) throw erro;
          liberarSaida();
          router.dismissTo({ pathname: '/entrar', params: { cadastro: 'concluido' } });
        }
      }}
    />
  );
}
