import { Redirect } from 'expo-router';

import { useSessao } from '../../auth/ProvedorSessao';
import Equipe from '../../screens/ajustes/Equipe';

export default function RotaEquipe() {
  const { conta, requisitar } = useSessao();
  if (!['PROPRIETARIO', 'ADMINISTRADOR'].includes(conta?.papel)) {
    return <Redirect href="/restrito" />;
  }
  return <Equipe key={conta.contaId} contaId={conta.contaId} requisitar={requisitar} />;
}
