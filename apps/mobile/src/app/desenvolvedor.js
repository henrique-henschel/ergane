import { randomUUID } from 'expo-crypto';
import { useAudioPlayer } from 'expo-audio';
import { router } from 'expo-router';
import { useTema } from '../ajustes/ProvedorAparencia';
import { notificacoesDoSistema } from '../notificacoes';
import { Desenvolvedor } from '../screens/ajustes/Ajustes';

export default function RotaDesenvolvedor() {
  const tema = useTema();
  const audio = useAudioPlayer(require('../../assets/venda-confirmada.wav'));

  async function notificar() {
    const resultado = await notificacoesDoSistema.publicarTeste(randomUUID());
    if (resultado === 'publicada') return 'Notificação de teste enviada.';
    if (resultado === 'indisponivel') throw new Error('Este teste está disponível no Android.');
    if (resultado === 'bloqueada') throw new Error('Permita as notificações da Ergane nos ajustes do Android.');
    throw new Error('A notificação não pôde ser enviada. Tente de novo.');
  }

  async function reproduzir() {
    await audio.seekTo(0);
    audio.play();
    return 'Som de venda reproduzido.';
  }

  return <Desenvolvedor tema={tema} onVoltar={() => router.dismissTo('/ajustes')} onNotificar={notificar} onSom={reproduzir} />;
}
