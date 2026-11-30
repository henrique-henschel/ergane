import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const acoes = {
    filtro: { rotulo: 'Filtrar' },
    compartilhar: { rotulo: 'Compartilhar', simbolo: '↑' },
};

export default function CabecalhoVenda({
    titulo,
    onVoltar,
    acaoDireita,
    onAcaoDireita,
    alinhamento = 'centro',
}) {
    const acao = acoes[acaoDireita];

    return (
        <View style={styles.container}>
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                hitSlop={2}
                style={styles.botao}
                onPress={onVoltar}
            >
                <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
                    <Path
                        d="M12.5 15L7.5 10L12.5 5"
                        strokeWidth={1.83333}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        stroke="#101115"
                    />
                </Svg>
            </TouchableOpacity>

            <Text
                accessibilityRole="header"
                numberOfLines={1}
                style={[styles.titulo, alinhamento === 'esquerda' && styles.tituloEsquerda]}
            >
                {titulo}
            </Text>

            {acao ? (
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={acao.rotulo}
                    hitSlop={2}
                    style={styles.botao}
                    onPress={onAcaoDireita}
                >
                    {acaoDireita === 'filtro' ? (
                        <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
                            <Path
                                d="M2.5 4.16699H17.5L11.6667 10.8337V15.8337L8.33333 17.5003V10.8337L2.5 4.16699Z"
                                strokeWidth={1.83333}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                stroke="#101115"
                            />
                        </Svg>
                    ) : (
                        <Text style={styles.iconeAcao}>{acao.simbolo}</Text>
                    )}
                </TouchableOpacity>
            ) : (
                <View style={styles.espacador} />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    botao: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    titulo: {
        minWidth: 0,
        flex: 1,
        marginHorizontal: 10,
        color: '#101115',
        fontSize: 16,
        fontWeight: '700',
        textAlign: 'center',
    },
    tituloEsquerda: {
        textAlign: 'left',
    },
    espacador: {
        width: 44,
        height: 44,
    },
    iconeAcao: {
        color: '#101115',
        fontSize: 23,
        fontWeight: '600',
    },
});
