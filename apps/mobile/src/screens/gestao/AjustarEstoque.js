import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { espaco, numero, raio, tipo } from '../../../theme';
import { FileiraChips, Stepper } from '../../components/Controles';
import { Rebote } from '../../components/Movimento';
import { FolhaV4, NotaV4 } from '../../components/TelaV4';
import { criarUseEstilos, useTema } from '../../hooks/useTema';
import { formatarSaldo } from '../../utils/produtoExibicao';
import { Botao } from '../acesso/componentes';

const TIPOS_AJUSTE = ['Entrada', 'Perda', 'Contagem'];

function arredondarSaldo(numero) {
  return Math.round(numero * 1000) / 1000;
}

/** UC08: sheet "Ajustar estoque" (AjustarEstoque.png). Arrastar para baixo, X ou fundo fecham. */
export default function AjustarEstoque({
  visivel,
  produto,
  salvando = false,
  erro = null,
  onFechar,
  onConfirmar,
}) {
  const tema = useTema();
  const styles = useEstilos();
  const [tipoAjuste, setTipoAjuste] = useState('Entrada');
  const [valor, setValor] = useState(20);

  const saldoAtual = produto?.quantidade?.saldo;
  const possuiSaldo = saldoAtual !== null && saldoAtual !== undefined;
  const estoqueAtual = possuiSaldo ? Number(saldoAtual) : 0;

  useEffect(() => {
    if (visivel) {
      setTipoAjuste('Entrada');
      setValor(20);
    }
  }, [visivel]);

  if (!produto) return null;

  function selecionarTipo(novoTipo) {
    setTipoAjuste(novoTipo);
    if (novoTipo === 'Entrada') setValor(20);
    else if (novoTipo === 'Perda') setValor(Math.min(estoqueAtual, 1));
    else setValor(estoqueAtual);
  }

  const limitar = (novo) => {
    const positivo = Math.max(0, arredondarSaldo(novo));
    return tipoAjuste === 'Perda' ? Math.min(estoqueAtual, positivo) : positivo;
  };

  const novoEstoque = tipoAjuste === 'Entrada'
    ? arredondarSaldo(estoqueAtual + valor)
    : tipoAjuste === 'Perda'
      ? Math.max(0, arredondarSaldo(estoqueAtual - valor))
      : arredondarSaldo(valor);

  const textoPrincipal = tipoAjuste === 'Entrada' ? `+${formatarSaldo(valor)}`
    : tipoAjuste === 'Perda' ? `−${formatarSaldo(valor)}` : formatarSaldo(valor);
  const atalhos = tipoAjuste === 'Perda' ? [1, 5, 10] : [10, 20, 50];
  const subtituloEstoque = possuiSaldo
    ? `hoje ${formatarSaldo(estoqueAtual)} un.`
    : produto.quantidade?.situacao === 'SALDO_DESCONHECIDO' ? 'saldo desconhecido' : 'sem controle ativo';

  function fecharSeguro() {
    if (!salvando) onFechar?.();
  }

  function confirmar() {
    if (visivel && !salvando && onConfirmar) onConfirmar({ tipoAjuste, valor, novoEstoque });
  }

  return (
    <FolhaV4
      visivel={visivel}
      onFechar={fecharSeguro}
      bloqueada={salvando}
      titulo="Ajustar estoque"
      subtitulo={`${produto.nomeExibicao || produto.nome} · ${subtituloEstoque}`}
      rodape={<Botao carregando={salvando} haptico="sucesso" onPress={confirmar}>Confirmar ajuste</Botao>}
    >
      <View style={styles.grupo}>
        <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Tipo de ajuste</Text>
        <FileiraChips segmentado rotulo="Tipo de ajuste" valor={tipoAjuste} onChange={selecionarTipo}
          opcoes={TIPOS_AJUSTE.map((id) => ({ id, rotulo: id, desabilitado: salvando }))} />
      </View>

      <View style={styles.grupo}>
        <View style={[styles.cartao, { backgroundColor: tema.superficie }]}>
          <Stepper variante="grande" valor={valor} rotulo="quantidade" minimo={0}
            maximo={tipoAjuste === 'Perda' ? estoqueAtual : undefined}
            onMenos={() => setValor((atual) => limitar(atual - 1))}
            onMais={() => setValor((atual) => limitar(atual + 1))}
            texto={(
              <View style={styles.valor} accessibilityLiveRegion="polite">
                <Rebote chave={valor}>
                  <Text maxFontSizeMultiplier={1.2} style={[tipo.dinheiro, { color: tema.tinta }]}>{textoPrincipal}</Text>
                </Rebote>
                <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>{valor === 1 ? 'unidade' : 'unidades'}</Text>
              </View>
            )} />
        </View>
        <View style={styles.atalhos}>
          {atalhos.map((item) => (
            <View key={item} style={styles.atalho}>
              <Botao variante="secundario" tamanho="medio" haptico desabilitado={salvando}
                rotulo={`${tipoAjuste === 'Perda' ? 'Tirar' : 'Somar'} ${item}`}
                onPress={() => setValor((atual) => limitar(atual + item))}>
                {tipoAjuste === 'Perda' ? `−${item}` : `+${item}`}
              </Botao>
            </View>
          ))}
        </View>
      </View>

      <View accessible accessibilityLabel={`Fica com ${formatarSaldo(novoEstoque)} unidades`}
        style={[styles.resultado, { backgroundColor: tema.sucesso[0] }]}>
        <Text style={[tipo.apoioForte, styles.flexivel, { color: tema.sucesso[1] }]}>Fica com</Text>
        <Text style={[tipo.secao, numero, { color: tema.sucesso[1] }]}>{formatarSaldo(novoEstoque)} un.</Text>
      </View>

      {erro ? <NotaV4 tema={tema} cor={tema.erro} icone="alert">{erro}</NotaV4> : null}
    </FolhaV4>
  );
}

// AjustarEstoque.png / EscuroAjustarEstoque.png
const useEstilos = criarUseEstilos(() => StyleSheet.create({
  flexivel: { flex: 1, minWidth: 0 },
  grupo: { gap: espaco.x3 },
  cartao: { borderRadius: raio.r28, padding: espaco.x4, flexDirection: 'row' },
  valor: { flex: 1, alignItems: 'center' },
  atalhos: { flexDirection: 'row', gap: espaco.x2 },
  atalho: { flex: 1 },
  resultado: {
    borderRadius: raio.r20, paddingHorizontal: espaco.x4, paddingVertical: espaco.x3,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x2,
  },
}));
