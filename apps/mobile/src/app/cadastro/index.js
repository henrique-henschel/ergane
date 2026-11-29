import { router } from 'expo-router';
import { useCadastro } from '../../components/DadosCadastro';
import { CriarConta } from '../../screens/acesso';

export default function RotaCriarConta() {
  const { dados, definirDados, erros, definirErros } = useCadastro();
  return (
    <CriarConta
      key={erros ? 'corrigir' : 'novo'}
      dados={dados ?? undefined}
      errosIniciais={erros ?? undefined}
      onVoltar={() => router.dismissTo('/')}
      onContinuar={(formulario) => {
        definirDados(formulario);
        definirErros(null);
        router.push('/cadastro/negocio');
      }}
    />
  );
}
