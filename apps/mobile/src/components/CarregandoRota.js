import { StyleSheet, View } from 'react-native';
import { espaco, medida } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { Botao } from '../screens/acesso/componentes';
import { Esqueleto } from './Blocos';
import { NotaV4, TelaV4 } from './TelaV4';

/**
 * Espera de uma rota que ainda busca seus dados (ex.: produto ou venda abertos por link).
 * Carregando: esqueletos com a forma final. Erro: nota + "Tentar de novo" + voltar.
 */
export default function CarregandoRota({ erro, onTentar, onVoltar, titulo, aviso, rotuloVoltar = 'Voltar' }) {
  const tema = useTema();
  return (
    <TelaV4 titulo={titulo} onVoltar={onVoltar}>
      {erro || aviso ? (
        <View style={styles.estado}>
          <NotaV4 tema={tema} cor={erro ? tema.erro : tema.atencao} icone="alert">{erro || aviso}</NotaV4>
          {onTentar && erro ? <Botao icone="sync" onPress={onTentar}>Tentar de novo</Botao> : null}
          <Botao variante="texto" onPress={onVoltar}>{rotuloVoltar}</Botao>
        </View>
      ) : (
        <View style={styles.estado}>
          <Esqueleto altura={medida.midiaHero} />
          <Esqueleto altura={medida.linha * 2} />
          <Esqueleto altura={medida.linha * 3} />
        </View>
      )}
    </TelaV4>
  );
}

const styles = StyleSheet.create({
  estado: { gap: espaco.x4 },
});
