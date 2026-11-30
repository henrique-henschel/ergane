
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
} from 'react-native';

import Header from '../../components/Header';
import { criarUseEstilos } from '../../hooks/useTema';
import { formatarCentavos } from '../../utils/dinheiro';

export default function VendaRegistrada({
  totalCentavos,
  registro,
  onNovaVenda,
  onVoltar,
}) {
  const styles = useEstilos();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.conteudo}>
        <Header onVoltar={onVoltar} modoVoltar />

        <Text style={styles.titulo}>
          Venda registrada!
        </Text>

        <Text style={styles.subtitulo}>
          Mais um passo no seu dia.
        </Text>

        {/* Ícone de sucesso */}
        <View style={styles.areaSucesso}>
          <View style={styles.iconeSucesso}>
            <Text style={styles.check}>
              ✓
            </Text>
          </View>

          <Text style={styles.textoSucesso}>
            ✓ Tudo certo
          </Text>
        </View>

        {/* Valor da venda */}
        <Text style={styles.valorTotal}>
          {formatarCentavos(totalCentavos)}
        </Text>

        <Text style={styles.descricaoPagamento}>
          Recebimento ainda não informado.
        </Text>

        {/* Número do registro */}
        <View style={styles.areaRegistro}>
          <Text selectable style={styles.registro}>
            Registro {registro}
          </Text>

          <Text style={styles.descricaoRegistro}>
            Você pode consultar ou corrigir no histórico.
          </Text>
        </View>

        <View style={styles.botoes}>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.botaoNovaVenda}
            onPress={onNovaVenda}
          >
            <Text style={styles.textoBotaoNovaVenda}>
              Nova venda
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.botaoHistorico}>
            <Text style={styles.textoBotaoHistorico}>
              Ver histórico
            </Text>
          </TouchableOpacity>
        </View>
      </View>

    </SafeAreaView>
  );
}

// Cores do V4 (Sucesso.png / EscuroSucesso.png): fundo do tema, selo verde suave e CTA do tema.
const useEstilos = criarUseEstilos((tema) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tema.fundo,
  },

  conteudo: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 15,
  },

  titulo: {
    fontSize: 25,
    fontWeight: '600',
    color: tema.tinta,
    marginTop: 15,
  },

  subtitulo: {
    fontSize: 13,
    color: tema.tintaSuave,
    marginTop: 5,
  },

  areaSucesso: {
    alignItems: 'center',
    marginTop: 28,
  },

  iconeSucesso: {
    width: 112,
    height: 112,
    borderRadius: 25,
    backgroundColor: tema.destaque,
    alignItems: 'center',
    justifyContent: 'center',
  },

  check: {
    fontSize: 76,
    fontWeight: '500',
    color: tema.destaqueTexto,
    lineHeight: 85,
  },

  textoSucesso: {
    fontSize: 12,
    color: tema.tintaSuave,
    marginTop: 28,
  },

  valorTotal: {
    fontSize: 32,
    fontWeight: '600',
    color: tema.tinta,
    textAlign: 'center',
    marginTop: 8,
  },

  descricaoPagamento: {
    fontSize: 11,
    color: tema.tintaFraca,
    textAlign: 'center',
    marginTop: 8,
  },

  areaRegistro: {
    marginTop: 44,
  },

  registro: {
    fontSize: 13,
    fontWeight: '600',
    color: tema.tinta,
  },

  descricaoRegistro: {
    fontSize: 12,
    color: tema.tintaSuave,
    marginTop: 8,
  },

  botoes: {
    marginTop: 'auto',
    marginBottom: 15,
    gap: 10,
  },

  botaoNovaVenda: {
    backgroundColor: tema.cta,
    borderRadius: 30,
    paddingVertical: 14,
    alignItems: 'center',
  },

  textoBotaoNovaVenda: {
    fontSize: 13,
    fontWeight: '600',
    color: tema.ctaTexto,
  },

  botaoHistorico: {
    backgroundColor: tema.superficie,
    borderRadius: 30,
    paddingVertical: 14,
    alignItems: 'center',
  },

  textoBotaoHistorico: {
    fontSize: 13,
    fontWeight: '600',
    color: tema.tinta,
  },
}));
