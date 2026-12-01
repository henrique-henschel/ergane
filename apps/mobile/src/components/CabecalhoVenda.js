import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { espaco, medida, raio, temas, tipo } from '../../theme';

const acoes = {
    filtro: { rotulo: 'Filtrar' },
    compartilhar: { rotulo: 'Compartilhar', simbolo: '↑' },
};

export default function CabecalhoVenda({
    titulo,
    onVoltar,
    voltarDesabilitado = false,
    acaoDireita,
    onAcaoDireita,
    alinhamento = 'centro',
    tema = temas.claro,
}) {
    const acao = acoes[acaoDireita];

    return (
        <View style={styles.container}>
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                accessibilityState={{ disabled: voltarDesabilitado }}
                hitSlop={2}
                style={[styles.botao, { backgroundColor: tema.superficie }, voltarDesabilitado && styles.desabilitado]}
                onPress={onVoltar}
                disabled={voltarDesabilitado}
            >
                <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
                    <Path
                        d="M12.5 15L7.5 10L12.5 5"
                        strokeWidth={1.83333}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        stroke={tema.tinta}
                    />
                </Svg>
            </TouchableOpacity>

            <Text
                accessibilityRole="header"
                numberOfLines={1}
                style={[styles.titulo, { color: tema.tinta }, alinhamento === 'esquerda' && styles.tituloEsquerda]}
            >
                {titulo}
            </Text>

            {acao ? (
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={acao.rotulo}
                    hitSlop={2}
                    style={[styles.botao, { backgroundColor: tema.superficie }]}
                    onPress={onAcaoDireita}
                >
                    {acaoDireita === 'filtro' ? (
                        <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
                            <Path
                                d="M2.5 4.16699H17.5L11.6667 10.8337V15.8337L8.33333 17.5003V10.8337L2.5 4.16699Z"
                                strokeWidth={1.83333}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                stroke={tema.tinta}
                            />
                        </Svg>
                    ) : (
                        <Text style={[tipo.secao, { color: tema.tinta }]}>{acao.simbolo}</Text>
                    )}
                </TouchableOpacity>
            ) : (
                <View style={styles.espacador} />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    desabilitado: { opacity: 0.45 },
    container: {
        minHeight: medida.cabecalho,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    botao: {
        width: medida.botaoIcone,
        height: medida.botaoIcone,
        borderRadius: raio.pilula,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titulo: {
        minWidth: 0,
        flex: 1,
        marginHorizontal: espaco.x2,
        ...tipo.secao,
        textAlign: 'center',
    },
    tituloEsquerda: {
        textAlign: 'left',
    },
    espacador: {
        width: medida.botaoIcone,
        height: medida.botaoIcone,
    },
});
